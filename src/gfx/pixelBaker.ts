import { Texture } from 'pixi.js';
import { PALETTE, rampHex } from '../config/palette';
import { TILE_H, TILE_W } from '../config/constants';
import type { CharacterCustomization, DecalKind, PropKind, TileKind } from '../types';

export type FacingDir = 'se' | 'sw' | 'ne' | 'nw';

function createCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  return [canvas, ctx];
}

function toNearestTexture(canvas: HTMLCanvasElement): Texture {
  const tex = Texture.from(canvas);
  tex.source.scaleMode = 'nearest';
  return tex;
}

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const BAYER2 = [
  [0, 2],
  [3, 1]
];

function bayer(x: number, y: number, ratio: number): boolean {
  return ratio > (BAYER2[y & 1][x & 1] + 0.5) / 4;
}

function inDiamond(x: number, y: number, cx: number, topY: number, w: number, h: number): boolean {
  const cy = topY + h / 2;
  return Math.abs(x - cx) / (w / 2) + Math.abs(y - cy) / (h / 2) <= 1.0;
}

function fillPoly(
  ctx: CanvasRenderingContext2D,
  pts: Array<[number, number]>,
  color: string,
  outline?: string
): void {
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
  if (outline) {
    ctx.strokeStyle = outline;
    ctx.lineWidth = 1;
    ctx.stroke();
  }
}

function isoProj(cx: number, baseY: number, lx: number, ly: number, lz: number): [number, number] {
  const oy = baseY - TILE_H / 2;
  return [Math.round(cx + (lx - ly)), Math.round(oy + (lx + ly) * 0.5 - lz)];
}

function drawIsoPrism(
  ctx: CanvasRenderingContext2D,
  cx: number,
  baseY: number,
  x0: number,
  x1: number,
  y0: number,
  y1: number,
  z0: number,
  z1: number,
  topHex: string,
  leftHex: string,
  rightHex: string,
  outline = PALETTE.ink
): void {
  const p010 = isoProj(cx, baseY, x0, y1, z0);
  const p110 = isoProj(cx, baseY, x1, y1, z0);
  const p100 = isoProj(cx, baseY, x1, y0, z0);
  const p001 = isoProj(cx, baseY, x0, y0, z1);
  const p101 = isoProj(cx, baseY, x1, y0, z1);
  const p111 = isoProj(cx, baseY, x1, y1, z1);
  const p011 = isoProj(cx, baseY, x0, y1, z1);

  fillPoly(ctx, [p010, p110, p111, p011], rampHex(leftHex, -0.14), outline);
  fillPoly(ctx, [p100, p110, p111, p101], rampHex(rightHex, -0.34), outline);
  fillPoly(ctx, [p001, p101, p111, p011], rampHex(topHex, 0.16), outline);
}

function drawIsoDecalLeft(
  ctx: CanvasRenderingContext2D,
  emissiveCtx: CanvasRenderingContext2D,
  cx: number,
  baseY: number,
  x0: number,
  x1: number,
  yPlane: number,
  z0: number,
  z1: number,
  color: string,
  emissiveAlpha = 0
): void {
  const a = isoProj(cx, baseY, x0, yPlane, z0);
  const b = isoProj(cx, baseY, x1, yPlane, z0);
  const c = isoProj(cx, baseY, x1, yPlane, z1);
  const d = isoProj(cx, baseY, x0, yPlane, z1);

  if (emissiveAlpha > 0) {
    emissiveCtx.save();
    emissiveCtx.globalAlpha = emissiveAlpha;
    fillPoly(
      emissiveCtx,
      [
        [a[0] - 3, a[1] + 3],
        [b[0] + 3, b[1] + 3],
        [c[0] + 3, c[1] - 3],
        [d[0] - 3, d[1] - 3]
      ],
      color
    );
    emissiveCtx.restore();

    ctx.save();
    ctx.globalAlpha = emissiveAlpha * 0.45;
    fillPoly(ctx, [a, b, c, d], color);
    ctx.restore();
  }
  fillPoly(ctx, [a, b, c, d], color);
}

function drawIsoDecalRight(
  ctx: CanvasRenderingContext2D,
  emissiveCtx: CanvasRenderingContext2D,
  cx: number,
  baseY: number,
  xPlane: number,
  y0: number,
  y1: number,
  z0: number,
  z1: number,
  color: string,
  emissiveAlpha = 0
): void {
  const a = isoProj(cx, baseY, xPlane, y0, z0);
  const b = isoProj(cx, baseY, xPlane, y1, z0);
  const c = isoProj(cx, baseY, xPlane, y1, z1);
  const d = isoProj(cx, baseY, xPlane, y0, z1);

  if (emissiveAlpha > 0) {
    emissiveCtx.save();
    emissiveCtx.globalAlpha = emissiveAlpha;
    fillPoly(
      emissiveCtx,
      [
        [a[0] - 3, a[1] + 3],
        [b[0] + 3, b[1] + 3],
        [c[0] + 3, c[1] - 3],
        [d[0] - 3, d[1] - 3]
      ],
      color
    );
    emissiveCtx.restore();
  }
  fillPoly(ctx, [a, b, c, d], color);
}

function px(ctx: CanvasRenderingContext2D, x: number, y: number, color: string): void {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), 1, 1);
}

function bakeTile(kind: TileKind): Texture {
  const [canvas, ctx] = createCanvas(TILE_W, TILE_H);
  const cx = TILE_W / 2;
  const rand = mulberry32(kind.length * 911 + kind.charCodeAt(0) * 53);

  if (kind === 'void') return toNearestTexture(canvas);

  for (let y = 0; y < TILE_H; y++) {
    for (let x = 0; x < TILE_W; x++) {
      if (!inDiamond(x + 0.5, y + 0.5, cx, 0, TILE_W, TILE_H)) continue;

      const u = (x - cx) / (TILE_W / 2) + (y - TILE_H / 2) / (TILE_H / 2);
      const v = (y - TILE_H / 2) / (TILE_H / 2) - (x - cx) / (TILE_W / 2);
      const edge = 1 - (Math.abs(x + 0.5 - cx) / (TILE_W / 2) + Math.abs(y + 0.5 - TILE_H / 2) / (TILE_H / 2));
      const n = rand();

      let color: string = PALETTE.aptFloorA;

      if (kind === 'floor_apt') {
        const plank = Math.floor((u + 2) * 2) % 2 === 0;
        const seam = Math.abs((u * 2) % 1) < 0.06 || Math.abs(v % 1) < 0.05;
        if (edge < 0.04) {
          color = rampHex(PALETTE.aptFloorA, -0.35);
        } else if (seam) {
          color = rampHex(PALETTE.aptFloorA, -0.28);
        } else {
          const base = plank ? PALETTE.aptFloorB : PALETTE.aptFloorA;
          const shift = bayer(x, y, 0.35 + (n > 0.86 ? 0.25 : 0)) ? 0.14 : -0.06;
          color = rampHex(base, shift);
        }
      } else if (kind === 'floor_apt_rug') {
        const trim = edge < 0.14 && edge >= 0.06;
        if (edge < 0.05) {
          color = rampHex(PALETTE.aptRugA, -0.4);
        } else if (trim) {
          color = (x + y) % 6 === 0 ? PALETTE.neonYellow : PALETTE.neonPink;
        } else {
          const weave = ((x + y) & 1) === 0;
          color = rampHex(weave ? PALETTE.aptRugB : PALETTE.aptRugA, weave ? 0.12 : -0.1);
        }
      } else if (kind === 'floor_street') {
        const wetBand = Math.abs(y - 14 + Math.sin(x * 0.14) * 2.5) < 3.2;
        if (edge < 0.03) {
          color = rampHex(PALETTE.asphaltA, -0.3);
        } else if (wetBand) {
          const streak =
            (x + y * 2) % 13 === 0 ? PALETTE.neonCyan : (x + y) % 17 === 0 ? PALETTE.neonPink : PALETTE.asphaltWet;
          color = n > 0.78 ? rampHex(streak, -0.25, 0.85) : rampHex(PALETTE.asphaltWet, 0.08);
        } else {
          color = rampHex(bayer(x, y, 0.28) ? PALETTE.asphaltB : PALETTE.asphaltA, n > 0.96 ? 0.2 : -0.08);
        }
      } else if (kind === 'floor_crosswalk') {
        const bar = Math.abs(u) < 0.55 && Math.abs(v) < 0.85 && Math.floor((v + 1) * 3) % 2 === 0;
        color = bar ? rampHex(PALETTE.crosswalk, n < 0.12 ? -0.25 : 0.15) : PALETTE.asphaltA;
      } else if (kind === 'floor_sidewalk') {
        const curb = edge < 0.09;
        const seam = Math.abs(u % 1) < 0.04 || Math.abs(v % 1) < 0.04;
        if (edge < 0.04) {
          color = rampHex(PALETTE.sidewalkA, -0.4);
        } else if (curb) {
          color = y > TILE_H / 2 ? rampHex(PALETTE.sidewalkA, -0.32) : rampHex(PALETTE.sidewalkB, 0.24);
        } else if (seam) {
          color = rampHex(PALETTE.sidewalkA, -0.34);
        } else {
          color = rampHex(bayer(x, y, 0.42) ? PALETTE.sidewalkB : PALETTE.sidewalkA, n > 0.93 ? 0.18 : -0.06);
        }
      }

      ctx.fillStyle = color;
      ctx.fillRect(x, y, 1, 1);
    }
  }

  return toNearestTexture(canvas);
}

function bakeDecal(kind: DecalKind): Texture {
  const w = 96;
  const h = 48;
  const [canvas, ctx] = createCanvas(w, h);
  const cx = w / 2;
  const cy = h / 2;

  switch (kind) {
    case 'rug_shadow':
      fillPoly(ctx, [[cx, 8], [cx + 42, cy], [cx, 40], [cx - 42, cy]], 'rgba(10, 8, 24, 0.35)');
      break;
    case 'cable_strip':
      ctx.fillStyle = PALETTE.ink;
      ctx.fillRect(16, 28, 64, 3);
      ctx.fillStyle = PALETTE.neonCyan;
      ctx.fillRect(20, 29, 24, 1);
      ctx.fillStyle = PALETTE.neonPink;
      ctx.fillRect(48, 29, 22, 1);
      break;
    case 'neon_spill_cyan':
      fillPoly(ctx, [[cx, 10], [cx + 36, cy], [cx, 38], [cx - 36, cy]], 'rgba(0, 240, 255, 0.14)');
      break;
    case 'neon_spill_pink':
      fillPoly(ctx, [[cx, 10], [cx + 36, cy], [cx, 38], [cx - 36, cy]], 'rgba(255, 0, 127, 0.15)');
      break;
    case 'neon_spill_yellow':
      fillPoly(ctx, [[cx, 10], [cx + 36, cy], [cx, 38], [cx - 36, cy]], 'rgba(252, 238, 10, 0.14)');
      break;
    case 'puddle_ripple':
      ctx.strokeStyle = 'rgba(0, 240, 255, 0.35)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.ellipse(cx, cy, 22, 10, 0, 0, Math.PI * 2);
      ctx.stroke();
      break;
    case 'trash_bag':
      ctx.fillStyle = '#1b2033';
      ctx.fillRect(cx - 8, cy - 4, 16, 10);
      ctx.fillStyle = '#364166';
      ctx.fillRect(cx - 6, cy - 3, 6, 4);
      break;
    case 'flyer_scatter':
      ctx.fillStyle = '#fcee0a';
      ctx.fillRect(cx - 10, cy - 2, 5, 3);
      ctx.fillStyle = '#00f0ff';
      ctx.fillRect(cx + 3, cy + 1, 6, 3);
      ctx.fillStyle = '#ff007f';
      ctx.fillRect(cx - 2, cy - 5, 4, 3);
      break;
  }

  return toNearestTexture(canvas);
}

export interface BakedAssets {
  tiles: Record<TileKind, Texture>;
  props: Record<PropKind, Texture>;
  emissives: Partial<Record<PropKind, Texture>>;
  decals: Record<DecalKind, Texture>;
  bakePlayerSprites: (config: CharacterCustomization) => Record<FacingDir, [Texture, Texture, Texture]>;
}

function bakeProp(kind: PropKind): { tex: Texture; emissive?: Texture } {
  // Oversized 96x128 canvas so awnings, hanging lanterns, and lamp halos break the 1-tile box
  const w = 96;
  const h = 128;
  const cx = w / 2;
  const baseY = h - 14;
  const [canvas, ctx] = createCanvas(w, h);
  const [eCanvas, eCtx] = createCanvas(w, h);
  let hasEmissive = false;

  const glowLeft = (x0: number, x1: number, yPlane: number, z0: number, z1: number, color: string, alpha = 0.65) => {
    hasEmissive = true;
    drawIsoDecalLeft(ctx, eCtx, cx, baseY, x0, x1, yPlane, z0, z1, color, alpha);
  };

  const glowRight = (xPlane: number, y0: number, y1: number, z0: number, z1: number, color: string, alpha = 0.65) => {
    hasEmissive = true;
    drawIsoDecalRight(ctx, eCtx, cx, baseY, xPlane, y0, y1, z0, z1, color, alpha);
  };

  switch (kind) {
    case 'wall_apt': {
      drawIsoPrism(ctx, cx, baseY, -16, 16, -16, -8, 0, 50, PALETTE.aptWallTop, PALETTE.aptWallBase, PALETTE.shadow);
      drawIsoDecalLeft(ctx, eCtx, cx, baseY, -16, 16, -8, 0, 4, PALETTE.metalDark);
      glowLeft(-16, 16, -8, 4, 6, PALETTE.aptWallTrim, 0.35);
      drawIsoDecalLeft(ctx, eCtx, cx, baseY, -12, 12, -8, 12, 42, rampHex(PALETTE.aptWallBase, -0.15));
      break;
    }

    case 'wall_apt_left': {
      drawIsoPrism(ctx, cx, baseY, -16, -8, -16, 16, 0, 50, PALETTE.aptWallTop, PALETTE.aptWallBase, rampHex(PALETTE.aptWallBase, -0.2));
      drawIsoDecalRight(ctx, eCtx, cx, baseY, -8, -16, 16, 0, 4, PALETTE.metalDark);
      glowRight(-8, -16, 16, 4, 6, PALETTE.aptWallTrim, 0.35);
      drawIsoDecalRight(ctx, eCtx, cx, baseY, -8, -12, 12, 12, 42, rampHex(PALETTE.aptWallBase, -0.26));
      break;
    }

    case 'wall_apt_corner': {
      drawIsoPrism(ctx, cx, baseY, -16, 16, -16, -8, 0, 50, PALETTE.aptWallTop, PALETTE.aptWallBase, PALETTE.shadow);
      drawIsoPrism(ctx, cx, baseY, -16, -8, -8, 16, 0, 50, PALETTE.aptWallTop, PALETTE.aptWallBase, rampHex(PALETTE.aptWallBase, -0.2));
      glowLeft(-8, 16, -8, 4, 6, PALETTE.aptWallTrim, 0.35);
      glowRight(-8, -8, 16, 4, 6, PALETTE.aptWallTrim, 0.35);
      break;
    }

    case 'wall_window': {
      drawIsoPrism(ctx, cx, baseY, -16, 16, -16, -8, 0, 50, PALETTE.aptWallTop, PALETTE.aptWallBase, PALETTE.shadow);
      drawIsoDecalLeft(ctx, eCtx, cx, baseY, -16, 16, -8, 0, 4, PALETTE.metalDark);
      glowLeft(-16, 16, -8, 4, 6, PALETTE.aptWallTrim, 0.35);
      drawIsoDecalLeft(ctx, eCtx, cx, baseY, -12, 12, -8, 12, 42, PALETTE.ink);
      drawIsoDecalLeft(ctx, eCtx, cx, baseY, -11, 11, -8, 13, 41, '#10183a');
      drawIsoDecalLeft(ctx, eCtx, cx, baseY, -10, -4, -8, 13, 28, '#080b18');
      drawIsoDecalLeft(ctx, eCtx, cx, baseY, -3, 3, -8, 13, 34, '#090d1f');
      drawIsoDecalLeft(ctx, eCtx, cx, baseY, 4, 10, -8, 13, 24, '#080b18');
      glowLeft(-8, -6, -8, 22, 24, PALETTE.neonCyan, 0.75);
      glowLeft(-1, 1, -8, 28, 30, PALETTE.neonPink, 0.75);
      glowLeft(6, 8, -8, 19, 21, PALETTE.neonYellow, 0.75);
      drawIsoDecalLeft(ctx, eCtx, cx, baseY, -0.5, 0.5, -8, 13, 41, PALETTE.metalDark);
      break;
    }

    case 'wall_street': {
      drawIsoPrism(ctx, cx, baseY, -16, 16, -16, -6, 0, 58, PALETTE.metalMid, PALETTE.metalDark, PALETTE.ink);
      drawIsoDecalLeft(ctx, eCtx, cx, baseY, -12, 12, -6, 0, 26, '#141925');
      for (let z = 3; z < 25; z += 4) {
        drawIsoDecalLeft(ctx, eCtx, cx, baseY, -12, 12, -6, z, z + 1, '#263046');
      }
      glowLeft(-14, 14, -6, 28, 31, PALETTE.neonPink, 0.65);
      glowLeft(-10, 10, -6, 38, 43, PALETTE.neonCyan, 0.6);
      glowLeft(-8, 6, -6, 46, 48, PALETTE.neonYellow, 0.5);
      break;
    }

    case 'bed': {
      fillPoly(
        ctx,
        [isoProj(cx, baseY, -15, -15, 0), isoProj(cx, baseY, 16, -15, 0), isoProj(cx, baseY, 16, 16, 0), isoProj(cx, baseY, -15, 16, 0)],
        'rgba(8, 7, 20, 0.45)'
      );
      drawIsoPrism(ctx, cx, baseY, -13, 13, -14, 14, 0, 5, PALETTE.bedFrame, PALETTE.metalDark, PALETTE.ink);
      drawIsoPrism(ctx, cx, baseY, -13, 13, -14, -10, 5, 18, PALETTE.metalMid, PALETTE.metalDark, PALETTE.ink);
      glowLeft(-10, 10, -10, 13, 15, PALETTE.neonYellow, 0.7);
      drawIsoPrism(ctx, cx, baseY, -12, 12, -10, 13, 5, 10, PALETTE.bedPillow, '#94a3b8', '#64748b');
      drawIsoPrism(ctx, cx, baseY, -12, 12, -2, 13, 5, 12, PALETTE.bedSheet, rampHex(PALETTE.bedSheet, -0.25), rampHex(PALETTE.bedSheet, -0.45));
      drawIsoPrism(ctx, cx, baseY, -10, -1, -9, -3, 10, 13, '#e2e8f0', '#cbd5e1', '#94a3b8');
      drawIsoPrism(ctx, cx, baseY, 1, 10, -9, -3, 10, 13, '#e2e8f0', '#cbd5e1', '#94a3b8');
      break;
    }

    case 'terminal': {
      drawIsoPrism(ctx, cx, baseY, -13, -9, -10, 10, 0, 14, PALETTE.metalDark, PALETTE.ink, PALETTE.ink);
      drawIsoPrism(ctx, cx, baseY, 9, 13, -10, 10, 0, 14, PALETTE.metalDark, PALETTE.ink, PALETTE.ink);
      drawIsoPrism(ctx, cx, baseY, -14, 14, -11, 11, 13, 16, PALETTE.metalMid, PALETTE.metalDark, PALETTE.ink);
      drawIsoPrism(ctx, cx, baseY, -2, 2, -6, -2, 16, 20, PALETTE.metalDark, PALETTE.ink, PALETTE.ink);
      drawIsoPrism(ctx, cx, baseY, -11, 11, -8, -4, 20, 34, PALETTE.metalLight, PALETTE.metalMid, PALETTE.metalDark);
      drawIsoDecalLeft(ctx, eCtx, cx, baseY, -9, 9, -4, 22, 32, PALETTE.ink);
      drawIsoDecalLeft(ctx, eCtx, cx, baseY, -8, 8, -4, 23, 31, '#052b36');
      glowLeft(-7, 3, -4, 28, 29, PALETTE.neonCyan, 0.8);
      glowLeft(-7, 6, -4, 25, 26, PALETTE.neonGreen, 0.7);
      glowLeft(-6, 6, 4, 16, 17, PALETTE.neonPink, 0.65);
      break;
    }

    case 'fridge': {
      drawIsoPrism(ctx, cx, baseY, -10, 10, -9, 9, 0, 36, PALETTE.metalLight, PALETTE.metalMid, PALETTE.metalDark);
      drawIsoDecalLeft(ctx, eCtx, cx, baseY, -10, 10, 9, 23, 24, PALETTE.ink);
      glowLeft(-7, -5, 9, 6, 32, PALETTE.neonCyan, 0.75);
      glowLeft(5, 7, 9, 28, 30, PALETTE.neonAmber, 0.6);
      break;
    }

    case 'door_to_street':
    case 'door_to_apt': {
      const glow = kind === 'door_to_street' ? PALETTE.neonYellow : PALETTE.neonCyan;
      drawIsoPrism(ctx, cx, baseY, -14, 14, -4, 4, 0, 44, PALETTE.metalMid, PALETTE.metalDark, PALETTE.ink);
      drawIsoDecalLeft(ctx, eCtx, cx, baseY, -9, 9, 4, 0, 37, '#060914');
      glowLeft(-11, -9, 4, 0, 39, glow, 0.8);
      glowLeft(9, 11, 4, 0, 39, glow, 0.8);
      glowLeft(-11, 11, 4, 37, 39, glow, 0.8);
      glowLeft(11, 13, 4, 18, 22, PALETTE.neonGreen, 0.7);
      break;
    }

    case 'ramen_stall': {
      // Overhanging canopy extending beyond the 1-tile footprint
      drawIsoPrism(ctx, cx, baseY, -15, 15, -10, 10, 0, 16, PALETTE.woodWarm, rampHex(PALETTE.woodWarm, -0.25), rampHex(PALETTE.woodWarm, -0.45));
      glowLeft(-14, 14, 10, 11, 13, PALETTE.neonAmber, 0.65);
      drawIsoPrism(ctx, cx, baseY, -14, -12, -9, -7, 16, 38, PALETTE.metalMid, PALETTE.metalDark, PALETTE.ink);
      drawIsoPrism(ctx, cx, baseY, 12, 14, -9, -7, 16, 38, PALETTE.metalMid, PALETTE.metalDark, PALETTE.ink);
      drawIsoPrism(ctx, cx, baseY, -24, 24, -14, 18, 36, 44, PALETTE.neonPink, rampHex(PALETTE.neonPink, -0.3), PALETTE.aptRugA);
      glowLeft(-18, -12, 18, 28, 35, PALETTE.neonAmber, 0.85);
      glowLeft(12, 18, 18, 28, 35, PALETTE.neonAmber, 0.85);
      drawIsoPrism(ctx, cx, baseY, -4, 4, 2, 8, 16, 19, PALETTE.crosswalk, '#94a3b8', '#64748b');
      glowLeft(-2, 2, 8, 18, 19, PALETTE.neonYellow, 0.6);
      drawIsoPrism(ctx, cx, baseY, -10, -6, 12, 15, 0, 7, PALETTE.metalLight, PALETTE.metalDark, PALETTE.ink);
      drawIsoPrism(ctx, cx, baseY, 6, 10, 12, 15, 0, 7, PALETTE.metalLight, PALETTE.metalDark, PALETTE.ink);
      break;
    }

    case 'vending': {
      drawIsoPrism(ctx, cx, baseY, -11, 11, -9, 9, 0, 38, PALETTE.metalLight, PALETTE.metalMid, PALETTE.metalDark);
      drawIsoDecalLeft(ctx, eCtx, cx, baseY, -8, 8, 9, 14, 33, PALETTE.ink);
      drawIsoDecalLeft(ctx, eCtx, cx, baseY, -7, 7, 9, 15, 32, '#072235', 0.35);
      const cols = [PALETTE.neonPink, PALETTE.neonYellow, PALETTE.neonCyan, PALETTE.neonGreen];
      for (let row = 0; row < 3; row++) {
        for (let col = 0; col < 3; col++) {
          glowLeft(-6 + col * 4.5, -3 + col * 4.5, 9, 17 + row * 5, 20 + row * 5, cols[(row + col) % cols.length], 0.55);
        }
      }
      drawIsoDecalLeft(ctx, eCtx, cx, baseY, -7, 7, 9, 4, 9, PALETTE.ink);
      break;
    }

    case 'streetlamp': {
      drawIsoPrism(ctx, cx, baseY, -4, 4, -4, 4, 0, 5, PALETTE.metalMid, PALETTE.metalDark, PALETTE.ink);
      ctx.fillStyle = PALETTE.metalDark;
      ctx.fillRect(cx - 2, baseY - 76, 4, 62);
      ctx.fillStyle = PALETTE.metalLight;
      ctx.fillRect(cx - 1, baseY - 76, 1, 62);
      ctx.fillStyle = PALETTE.metalMid;
      ctx.fillRect(cx - 2, baseY - 76, 18, 3);
      ctx.fillStyle = PALETTE.neonYellow;
      ctx.fillRect(cx + 9, baseY - 73, 7, 3);
      hasEmissive = true;
      eCtx.fillStyle = PALETTE.neonYellow;
      eCtx.globalAlpha = 0.85;
      eCtx.fillRect(cx + 7, baseY - 75, 12, 7);
      eCtx.globalAlpha = 0.22;
      fillPoly(
        eCtx,
        [
          [cx + 8, baseY - 68],
          [cx + 18, baseY - 68],
          [cx + 42, baseY + 6],
          [cx - 18, baseY + 6]
        ],
        PALETTE.neonYellow
      );
      break;
    }

    case 'holo_sign': {
      drawIsoPrism(ctx, cx, baseY, -5, 5, -5, 5, 0, 6, PALETTE.metalDark, PALETTE.ink, PALETTE.ink);
      ctx.fillStyle = PALETTE.metalMid;
      ctx.fillRect(cx - 2, baseY - 50, 4, 38);
      ctx.fillStyle = PALETTE.neonPink;
      ctx.fillRect(cx - 26, baseY - 78, 52, 28);
      for (let sy = 0; sy < 28; sy += 2) {
        ctx.fillStyle = 'rgba(16, 14, 32, 0.38)';
        ctx.fillRect(cx - 26, baseY - 78 + sy, 52, 1);
      }
      ctx.fillStyle = PALETTE.neonCyan;
      ctx.fillRect(cx - 20, baseY - 70, 40, 4);
      ctx.fillRect(cx - 14, baseY - 60, 28, 3);
      hasEmissive = true;
      eCtx.globalAlpha = 0.65;
      eCtx.fillStyle = PALETTE.neonPink;
      eCtx.fillRect(cx - 30, baseY - 82, 60, 36);
      eCtx.fillStyle = PALETTE.neonCyan;
      eCtx.fillRect(cx - 20, baseY - 70, 40, 4);
      break;
    }
  }

  return {
    tex: toNearestTexture(canvas),
    emissive: hasEmissive ? toNearestTexture(eCanvas) : undefined
  };
}

/**
 * Stardew-proportioned cyberpunk character sprite (24x36 crisp pixel art):
 * expressive rounded head, layered hair styles, shaded collar/jacket,
 * glowing cyber-visor, hip/boot silhouette, and customizable palette.
 */
function bakePlayerFrame(
  config: CharacterCustomization,
  dir: FacingDir,
  stepOffset: number,
  bobOffset: number
): Texture {
  const w = 32;
  const h = 44;
  const [canvas, ctx] = createCanvas(w, h);
  const cx = 16;
  const isBack = dir === 'ne' || dir === 'nw';
  const flipX = dir === 'sw' || dir === 'nw';

  ctx.save();
  if (flipX) {
    ctx.translate(w, 0);
    ctx.scale(-1, 1);
  }

  // Contact shadow
  ctx.fillStyle = 'rgba(16, 14, 32, 0.45)';
  ctx.fillRect(cx - 7, 37, 14, 4);

  // Boots (Stardew-style sturdy ankle boots with cyber trim)
  const lFootY = 33 + stepOffset;
  const rFootY = 33 - stepOffset;
  ctx.fillStyle = PALETTE.ink;
  ctx.fillRect(cx - 6, lFootY, 5, 5);
  ctx.fillRect(cx + 1, rFootY, 5, 5);
  ctx.fillStyle = rampHex(config.pantsColor, -0.35);
  ctx.fillRect(cx - 5, lFootY + 1, 3, 3);
  ctx.fillRect(cx + 2, rFootY + 1, 3, 3);
  px(ctx, cx - 5, lFootY + 3, config.accentColor);
  px(ctx, cx + 4, rFootY + 3, config.accentColor);

  // Pants
  ctx.fillStyle = config.pantsColor;
  ctx.fillRect(cx - 5, 27 + bobOffset, 4, 7);
  ctx.fillRect(cx + 1, 27 + bobOffset, 4, 7);
  px(ctx, cx - 4, 28 + bobOffset, rampHex(config.pantsColor, 0.25));

  // Jacket torso with shoulder puff & collar (Stardew silhouette)
  const ty = 18 + bobOffset;
  ctx.fillStyle = PALETTE.ink;
  ctx.fillRect(cx - 8, ty - 1, 16, 11);
  ctx.fillStyle = config.jacketColor;
  ctx.fillRect(cx - 7, ty, 14, 9);
  ctx.fillStyle = rampHex(config.jacketColor, -0.3);
  ctx.fillRect(cx - 7, ty + 6, 14, 3);
  // Arms
  ctx.fillStyle = rampHex(config.jacketColor, -0.15);
  ctx.fillRect(cx - 8, ty + 2, 2, 6);
  ctx.fillRect(cx + 6, ty + 2, 2, 6);
  // Cyber collar / stripe
  if (!isBack) {
    ctx.fillStyle = config.accentColor;
    ctx.fillRect(cx - 2, ty + 1, 4, 6);
    ctx.fillStyle = PALETTE.ink;
    ctx.fillRect(cx - 1, ty + 2, 2, 5);
  } else {
    ctx.fillStyle = config.accentColor;
    ctx.fillRect(cx - 1, ty + 2, 2, 5);
  }

  // Rounded Stardew-proportioned head
  const hy = 7 + bobOffset;
  ctx.fillStyle = PALETTE.ink;
  ctx.fillRect(cx - 6, hy, 12, 11);
  px(ctx, cx - 5, hy, PALETTE.ink);
  px(ctx, cx + 4, hy, PALETTE.ink);
  px(ctx, cx - 5, hy + 10, PALETTE.ink);
  px(ctx, cx + 4, hy + 10, PALETTE.ink);

  ctx.fillStyle = isBack ? config.hairColor : config.skinTone;
  ctx.fillRect(cx - 5, hy + 1, 10, 9);

  if (!isBack) {
    // Cheek / jaw shading
    ctx.fillStyle = rampHex(config.skinTone, -0.22);
    ctx.fillRect(cx + 2, hy + 4, 3, 5);
    // Warm cheek blush
    px(ctx, cx - 4, hy + 7, rampHex(config.accentColor, 0.25));
    // Eyes + glowing cyber-visor
    ctx.fillStyle = PALETTE.ink;
    ctx.fillRect(cx - 3, hy + 5, 2, 2);
    ctx.fillRect(cx + 2, hy + 5, 2, 2);
    ctx.fillStyle = config.visorColor;
    ctx.fillRect(cx - 4, hy + 4, 8, 1);
    px(ctx, cx - 3, hy + 4, '#ffffff');
  } else {
    ctx.fillStyle = rampHex(config.hairColor, -0.25);
    ctx.fillRect(cx - 5, hy + 1, 10, 9);
  }

  // Layered hair styles
  ctx.fillStyle = config.hairColor;
  ctx.fillRect(cx - 6, hy - 2, 12, 4);
  if (config.hairStyle === 'spikes') {
    px(ctx, cx - 5, hy - 4, config.hairColor);
    px(ctx, cx - 1, hy - 5, config.hairColor);
    px(ctx, cx + 3, hy - 4, config.hairColor);
    ctx.fillRect(cx - 6, hy + 1, 2, 5);
  } else if (config.hairStyle === 'mohawk') {
    ctx.fillRect(cx - 2, hy - 5, 4, 4);
    ctx.fillStyle = config.accentColor;
    ctx.fillRect(cx - 1, hy - 5, 2, 3);
  } else {
    // bob
    ctx.fillRect(cx - 6, hy + 1, 2, 7);
    ctx.fillRect(cx + 4, hy + 1, 2, 7);
  }
  ctx.fillStyle = rampHex(config.hairColor, 0.35);
  ctx.fillRect(cx - 4, hy - 2, 5, 1);

  ctx.restore();
  return toNearestTexture(canvas);
}

export function bakeAllAssets(): BakedAssets {
  const tileKinds: TileKind[] = [
    'floor_apt',
    'floor_apt_rug',
    'floor_street',
    'floor_crosswalk',
    'floor_sidewalk',
    'void'
  ];
  const propKinds: PropKind[] = [
    'wall_apt',
    'wall_apt_left',
    'wall_apt_corner',
    'wall_window',
    'wall_street',
    'bed',
    'terminal',
    'fridge',
    'door_to_street',
    'door_to_apt',
    'ramen_stall',
    'vending',
    'streetlamp',
    'holo_sign'
  ];
  const decalKinds: DecalKind[] = [
    'rug_shadow',
    'cable_strip',
    'neon_spill_cyan',
    'neon_spill_pink',
    'neon_spill_yellow',
    'puddle_ripple',
    'trash_bag',
    'flyer_scatter'
  ];

  const tiles = {} as Record<TileKind, Texture>;
  for (const k of tileKinds) tiles[k] = bakeTile(k);

  const props = {} as Record<PropKind, Texture>;
  const emissives: Partial<Record<PropKind, Texture>> = {};
  for (const k of propKinds) {
    const baked = bakeProp(k);
    props[k] = baked.tex;
    if (baked.emissive) emissives[k] = baked.emissive;
  }

  const decals = {} as Record<DecalKind, Texture>;
  for (const k of decalKinds) decals[k] = bakeDecal(k);

  const dirs: FacingDir[] = ['se', 'sw', 'ne', 'nw'];
  const bakePlayerSprites = (config: CharacterCustomization) => {
    const out = {} as Record<FacingDir, [Texture, Texture, Texture]>;
    for (const d of dirs) {
      out[d] = [
        bakePlayerFrame(config, d, 0, 0),
        bakePlayerFrame(config, d, 2, -1),
        bakePlayerFrame(config, d, -2, -1)
      ];
    }
    return out;
  };

  return { tiles, props, emissives, decals, bakePlayerSprites };
}
