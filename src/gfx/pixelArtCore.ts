import { CanvasSource, Texture } from 'pixi.js';

export interface PixelBuffer {
  width: number;
  height: number;
  data: Uint8ClampedArray;
}

const BAYER_4X4 = [
  [0, 8, 2, 10],
  [12, 4, 14, 6],
  [3, 11, 1, 9],
  [15, 7, 13, 5]
];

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

export function bayerPick(x: number, y: number, threshold: number): boolean {
  const v = (BAYER_4X4[y & 3][x & 3] + 0.5) / 16;
  return threshold > v;
}

function parseColor(color: string): [number, number, number, number] {
  const trimmed = color.trim();
  if (trimmed.startsWith('rgba(')) {
    const parts = trimmed
      .slice(5, -1)
      .split(',')
      .map((s) => Number(s.trim()));
    return [
      parts[0] || 0,
      parts[1] || 0,
      parts[2] || 0,
      Math.round((parts[3] ?? 1) * 255)
    ];
  }
  const hex = trimmed.replace('#', '');
  const full =
    hex.length === 3
      ? hex
          .split('')
          .map((c) => c + c)
          .join('')
      : hex;
  const num = Number.parseInt(full, 16);
  const r = (num >> 16) & 255;
  const g = (num >> 8) & 255;
  const b = num & 255;
  const a = full.length === 8 ? num & 255 : 255;
  return [r, g, b, a];
}

export function rampHex(hex: string, delta: number): string {
  const [r0, g0, b0] = parseColor(hex);
  const clamp = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
  if (delta >= 0) {
    // Hue-shifted warm highlight ramp (slight red/yellow lift, gentle blue restraint)
    const r = clamp(r0 + (255 - r0) * delta * 0.92 + delta * 14);
    const g = clamp(g0 + (255 - g0) * delta * 0.85 + delta * 6);
    const b = clamp(b0 + (255 - b0) * delta * 0.62);
    return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`;
  }
  // Hue-shifted cool shadow ramp (deeper indigo/cyan pull)
  const amt = Math.min(1, -delta);
  const r = clamp(r0 * (1 - amt * 0.92));
  const g = clamp(g0 * (1 - amt * 0.84));
  const b = clamp(b0 * (1 - amt * 0.68) + amt * 18);
  return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`;
}

export function createPixelBuffer(width: number, height: number): PixelBuffer {
  return {
    width,
    height,
    data: new Uint8ClampedArray(width * height * 4)
  };
}

export function putPx(buf: PixelBuffer, x: number, y: number, color: string): void {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  if (ix < 0 || iy < 0 || ix >= buf.width || iy >= buf.height) return;
  const [r, g, b, a] = parseColor(color);
  if (a === 0) return;
  const idx = (iy * buf.width + ix) * 4;
  if (a === 255) {
    buf.data[idx] = r;
    buf.data[idx + 1] = g;
    buf.data[idx + 2] = b;
    buf.data[idx + 3] = 255;
    return;
  }
  const srcA = a / 255;
  const dstA = buf.data[idx + 3] / 255;
  const outA = srcA + dstA * (1 - srcA);
  if (outA <= 0) return;
  buf.data[idx] = Math.round((r * srcA + buf.data[idx] * dstA * (1 - srcA)) / outA);
  buf.data[idx + 1] = Math.round((g * srcA + buf.data[idx + 1] * dstA * (1 - srcA)) / outA);
  buf.data[idx + 2] = Math.round((b * srcA + buf.data[idx + 2] * dstA * (1 - srcA)) / outA);
  buf.data[idx + 3] = Math.round(outA * 255);
}

export function fillRectPx(
  buf: PixelBuffer,
  x: number,
  y: number,
  w: number,
  h: number,
  color: string
): void {
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const x1 = Math.floor(x + w);
  const y1 = Math.floor(y + h);
  for (let py = y0; py < y1; py++) {
    for (let px = x0; px < x1; px++) {
      putPx(buf, px, py, color);
    }
  }
}

export function stampEllipseShadow(
  buf: PixelBuffer,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  alpha = 0.4
): void {
  const x0 = Math.floor(cx - rx);
  const x1 = Math.ceil(cx + rx);
  const y0 = Math.floor(cy - ry);
  const y1 = Math.ceil(cy + ry);
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      const nx = (x - cx) / Math.max(0.001, rx);
      const ny = (y - cy) / Math.max(0.001, ry);
      const d2 = nx * nx + ny * ny;
      if (d2 <= 1) {
        const falloff = (1 - d2) * alpha;
        putPx(buf, x, y, `rgba(9, 9, 20, ${falloff.toFixed(3)})`);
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
  alpha = 0.7
): void {
  const [r, g, b] = parseColor(color);
  const padX = Math.max(2, Math.round(w * 0.35));
  const padY = Math.max(2, Math.round(h * 0.35));
  const cx = x + w / 2;
  const cy = y + h / 2;
  const rx = w / 2 + padX;
  const ry = h / 2 + padY;

  for (let py = Math.floor(y - padY); py <= Math.ceil(y + h + padY); py++) {
    for (let px = Math.floor(x - padX); px <= Math.ceil(x + w + padX); px++) {
      if (px < 0 || py < 0 || px >= buf.width || py >= buf.height) continue;
      const dx = (px - cx) / Math.max(1, rx);
      const dy = (py - cy) / Math.max(1, ry);
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist >= 1) continue;
      const strength = Math.pow(1 - dist, 1.8) * alpha;
      const idx = (py * buf.width + px) * 4;
      const addA = Math.min(255, Math.round(strength * 255));
      buf.data[idx] = Math.min(255, buf.data[idx] + Math.round((r * addA) / 255));
      buf.data[idx + 1] = Math.min(255, buf.data[idx + 1] + Math.round((g * addA) / 255));
      buf.data[idx + 2] = Math.min(255, buf.data[idx + 2] + Math.round((b * addA) / 255));
      buf.data[idx + 3] = Math.max(buf.data[idx + 3], addA);
    }
  }
}

export function bufferToTexture(buf: PixelBuffer): Texture {
  const canvas = document.createElement('canvas');
  canvas.width = buf.width;
  canvas.height = buf.height;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const img = ctx.createImageData(buf.width, buf.height);
    img.data.set(buf.data);
    ctx.putImageData(img, 0, 0);
  }
  const source = new CanvasSource({
    resource: canvas,
    scaleMode: 'nearest'
  });
  return new Texture({ source });
}

export function drawAsciiStamp(
  buf: PixelBuffer,
  rows: string[],
  palette: Record<string, string>,
  ox: number,
  oy: number,
  flipX = false
): void {
  const h = rows.length;
  for (let y = 0; y < h; y++) {
    const row = rows[y];
    const w = row.length;
    for (let x = 0; x < w; x++) {
      const ch = row[flipX ? w - 1 - x : x];
      if (ch === '.' || ch === ' ') continue;
      const color = palette[ch];
      if (!color) continue;
      putPx(buf, ox + x, oy + y, color);
    }
  }
}
