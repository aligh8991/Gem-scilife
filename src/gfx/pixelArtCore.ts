import { Texture } from 'pixi.js';
import { PALETTE, rampHex } from '../config/palette';

export interface PixelBuffer {
  w: number;
  h: number;
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
}

const BAYER2 = [
  [0, 2],
  [3, 1]
];

export function createPixelBuffer(w: number, h: number): PixelBuffer {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  return { w, h, canvas, ctx };
}

export function bufferToTexture(buf: PixelBuffer): Texture {
  const tex = Texture.from(buf.canvas);
  tex.source.scaleMode = 'nearest';
  return tex;
}

export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function bayerPick(x: number, y: number, ratio: number): boolean {
  return ratio > (BAYER2[y & 1][x & 1] + 0.5) / 4;
}

export function putPx(buf: PixelBuffer, x: number, y: number, color: string): void {
  const ix = Math.round(x);
  const iy = Math.round(y);
  if (ix < 0 || iy < 0 || ix >= buf.w || iy >= buf.h) return;
  buf.ctx.fillStyle = color;
  buf.ctx.fillRect(ix, iy, 1, 1);
}

export function fillRectPx(buf: PixelBuffer, x: number, y: number, w: number, h: number, color: string): void {
  buf.ctx.fillStyle = color;
  buf.ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

export function drawAsciiStamp(
  buf: PixelBuffer,
  originX: number,
  originY: number,
  rows: string[],
  palette: Record<string, string>,
  flipX = false
): void {
  for (let r = 0; r < rows.length; r++) {
    const row = rows[r];
    for (let c = 0; c < row.length; c++) {
      const ch = row[c];
      if (ch === '.' || ch === ' ') continue;
      const color = palette[ch];
      if (!color) continue;
      const pxX = flipX ? originX + (row.length - 1 - c) : originX + c;
      putPx(buf, pxX, originY + r, color);
    }
  }
}

/**
 * Rasterizes a filled polygon directly into discrete pixel cells with
 * optional Stardew-style selective outlining (sel-out).
 */
export function fillPolyPx(
  buf: PixelBuffer,
  pts: Array<[number, number]>,
  baseHex: string,
  rampShift = 0,
  outlineHex?: string,
  lightDir: 'top-left' | 'top-right' = 'top-left'
): void {
  if (pts.length < 3) return;
  const minY = Math.max(0, Math.floor(Math.min(...pts.map((p) => p[1]))));
  const maxY = Math.min(buf.h - 1, Math.ceil(Math.max(...pts.map((p) => p[1]))));
  const minX = Math.max(0, Math.floor(Math.min(...pts.map((p) => p[0]))));
  const maxX = Math.min(buf.w - 1, Math.ceil(Math.max(...pts.map((p) => p[0]))));

  const mask = new Uint8Array((maxX - minX + 1) * (maxY - minY + 1));
  const stride = maxX - minX + 1;

  for (let y = minY; y <= maxY; y++) {
    const py = y + 0.5;
    const nodes: number[] = [];
    let j = pts.length - 1;
    for (let i = 0; i < pts.length; i++) {
      const yi = pts[i][1];
      const yj = pts[j][1];
      if ((yi < py && yj >= py) || (yj < py && yi >= py)) {
        const x = pts[i][0] + ((py - yi) / (yj - yi)) * (pts[j][0] - pts[i][0]);
        nodes.push(x);
      }
      j = i;
    }
    nodes.sort((a, b) => a - b);
    for (let i = 0; i < nodes.length - 1; i += 2) {
      const startX = Math.max(minX, Math.ceil(nodes[i]));
      const endX = Math.min(maxX, Math.floor(nodes[i + 1]));
      for (let x = startX; x <= endX; x++) {
        mask[(y - minY) * stride + (x - minX)] = 1;
      }
    }
  }

  const fillColor = rampHex(baseHex, rampShift);
  for (let y = minY; y <= maxY; y++) {
    for (let x = minX; x <= maxX; x++) {
      const idx = (y - minY) * stride + (x - minX);
      if (!mask[idx]) continue;

      let color = fillColor;
      if (outlineHex) {
        const nUp = y > minY ? mask[(y - 1 - minY) * stride + (x - minX)] : 0;
        const nDown = y < maxY ? mask[(y + 1 - minY) * stride + (x - minX)] : 0;
        const nLeft = x > minX ? mask[(y - minY) * stride + (x - 1 - minX)] : 0;
        const nRight = x < maxX ? mask[(y - minY) * stride + (x + 1 - minX)] : 0;
        if (!nUp || !nDown || !nLeft || !nRight) {
          const litEdge = lightDir === 'top-left' ? !nUp || !nLeft : !nUp || !nRight;
          color = litEdge ? rampHex(outlineHex, 0.35) : rampHex(outlineHex, -0.2);
        }
      }
      putPx(buf, x, y, color);
    }
  }
}

export function stampEllipseShadow(
  buf: PixelBuffer,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  alpha = 0.42
): void {
  const color = `rgba(16, 12, 32, ${alpha})`;
  for (let dy = -Math.ceil(ry); dy <= Math.ceil(ry); dy++) {
    for (let dx = -Math.ceil(rx); dx <= Math.ceil(rx); dx++) {
      const norm = (dx * dx) / (rx * rx) + (dy * dy) / (ry * ry);
      if (norm <= 1.0 && (norm <= 0.72 || bayerPick(cx + dx, cy + dy, 0.55))) {
        putPx(buf, cx + dx, cy + dy, color);
      }
    }
  }
}

export function stampGlowHalo(
  buf: PixelBuffer,
  x: number,
  y: number,
  w: number,
  h: number,
  color: string,
  alpha = 0.65
): void {
  buf.ctx.save();
  buf.ctx.globalAlpha = alpha * 0.35;
  fillRectPx(buf, x - 3, y - 3, w + 6, h + 6, color);
  buf.ctx.globalAlpha = alpha * 0.65;
  fillRectPx(buf, x - 1, y - 1, w + 2, h + 2, color);
  buf.ctx.globalAlpha = alpha;
  fillRectPx(buf, x, y, w, h, color);
  buf.ctx.restore();
}

export { PALETTE };
