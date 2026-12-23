import { Texture } from 'pixi.js';
import { TILE_H } from '../config/constants';
import { PALETTE, rampHex } from '../config/palette';
import type { DecalKind, PropKind } from '../types';
import {
  bufferToTexture,
  createPixelBuffer,
  fillPolyPx,
  fillRectPx,
  stampEllipseShadow,
  stampGlowHalo
} from './pixelArtCore';

function isoProj(cx: number, baseY: number, lx: number, ly: number, lz: number): [number, number] {
  const oy = baseY - TILE_H / 2;
  return [Math.round(cx + (lx - ly)), Math.round(oy + (lx + ly) * 0.5 - lz)];
}

function drawPrism(
  buf: ReturnType<typeof createPixelBuffer>,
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
  rightHex: string
): void {
  const p010 = isoProj(cx, baseY, x0, y1, z0);
  const p110 = isoProj(cx, baseY, x1, y1, z0);
  const p100 = isoProj(cx, baseY, x1, y0, z0);
  const p001 = isoProj(cx, baseY, x0, y0, z1);
  const p101 = isoProj(cx, baseY, x1, y0, z1);
  const p111 = isoProj(cx, baseY, x1, y1, z1);
  const p011 = isoProj(cx, baseY, x0, y1, z1);

  fillPolyPx(buf, [p010, p110, p111, p011], leftHex, -0.14, PALETTE.ink, 'top-left');
  fillPolyPx(buf, [p100, p110, p111, p101], rightHex, -0.34, PALETTE.ink, 'top-right');
  fillPolyPx(buf, [p001, p101, p111, p011], topHex, 0.16, PALETTE.ink, 'top-left');
}

function drawWallFaceLeft(
  buf: ReturnType<typeof createPixelBuffer>,
  eBuf: ReturnType<typeof createPixelBuffer>,
  cx: number,
  baseY: number,
  x0: number,
  x1: number,
  yPlane: number,
  z0: number,
  z1: number,
  color: string,
  glowAlpha = 0
): void {
  const pts: Array<[number, number]> = [
    isoProj(cx, baseY, x0, yPlane, z0),
    isoProj(cx, baseY, x1, yPlane, z0),
    isoProj(cx, baseY, x1, yPlane, z1),
    isoProj(cx, baseY, x0, yPlane, z1)
  ];
  fillPolyPx(buf, pts, color, glowAlpha > 0 ? 0.25 : 0);
  if (glowAlpha > 0) {
    const minX = Math.min(...pts.map((p) => p[0]));
    const minY = Math.min(...pts.map((p) => p[1]));
    const maxX = Math.max(...pts.map((p) => p[0]));
    const maxY = Math.max(...pts.map((p) => p[1]));
    stampGlowHalo(eBuf, minX, minY, Math.max(1, maxX - minX), Math.max(1, maxY - minY), color, glowAlpha);
  }
}

function drawWallFaceRight(
  buf: ReturnType<typeof createPixelBuffer>,
  eBuf: ReturnType<typeof createPixelBuffer>,
  cx: number,
  baseY: number,
  xPlane: number,
  y0: number,
  y1: number,
  z0: number,
  z1: number,
  color: string,
  glowAlpha = 0
): void {
  const pts: Array<[number, number]> = [
    isoProj(cx, baseY, xPlane, y0, z0),
    isoProj(cx, baseY, xPlane, y1, z0),
    isoProj(cx, baseY, xPlane, y1, z1),
    isoProj(cx, baseY, xPlane, y0, z1)
  ];
  fillPolyPx(buf, pts, color, glowAlpha > 0 ? 0.2 : -0.15);
  if (glowAlpha > 0) {
    const minX = Math.min(...pts.map((p) => p[0]));
    const minY = Math.min(...pts.map((p) => p[1]));
    const maxX = Math.max(...pts.map((p) => p[0]));
    const maxY = Math.max(...pts.map((p) => p[1]));
    stampGlowHalo(eBuf, minX, minY, Math.max(1, maxX - minX), Math.max(1, maxY - minY), color, glowAlpha);
  }
}

export function bakePropStamp(kind: PropKind): { tex: Texture; emissive?: Texture } {
  const w = 96;
  const h = 128;
  const cx = w / 2;
  const baseY = h - 14;
  const buf = createPixelBuffer(w, h);
  const eBuf = createPixelBuffer(w, h);
  let hasEmissive = false;

  const glowL = (x0: number, x1: number, yP: number, z0: number, z1: number, color: string, a = 0.7) => {
    hasEmissive = true;
    drawWallFaceLeft(buf, eBuf, cx, baseY, x0, x1, yP, z0, z1, color, a);
  };

  const glowR = (xP: number, y0: number, y1: number, z0: number, z1: number, color: string, a = 0.7) => {
    hasEmissive = true;
    drawWallFaceRight(buf, eBuf, cx, baseY, xP, y0, y1, z0, z1, color, a);
  };

  switch (kind) {
    case 'wall_apt':
      drawPrism(buf, cx, baseY, -16, 16, -16, -9, 0, 48, PALETTE.aptWallTop, PALETTE.aptWallBase, PALETTE.shadow);
      drawWallFaceLeft(buf, eBuf, cx, baseY, -16, 16, -9, 0, 4, PALETTE.metalDark);
      glowL(-16, 16, -9, 4, 6, PALETTE.aptWallTrim, 0.35);
      drawWallFaceLeft(buf, eBuf, cx, baseY, -12, 12, -9, 12, 40, rampHex(PALETTE.aptWallBase, -0.18));
      break;

    case 'wall_apt_left':
      drawPrism(buf, cx, baseY, -16, -9, -16, 16, 0, 48, PALETTE.aptWallTop, PALETTE.aptWallBase, rampHex(PALETTE.aptWallBase, -0.22));
      drawWallFaceRight(buf, eBuf, cx, baseY, -9, -16, 16, 0, 4, PALETTE.metalDark);
      glowR(-9, -16, 16, 4, 6, PALETTE.aptWallTrim, 0.35);
      drawWallFaceRight(buf, eBuf, cx, baseY, -9, -12, 12, 12, 40, rampHex(PALETTE.aptWallBase, -0.28));
      break;

    case 'wall_apt_corner':
      drawPrism(buf, cx, baseY, -16, 16, -16, -9, 0, 48, PALETTE.aptWallTop, PALETTE.aptWallBase, PALETTE.shadow);
      drawPrism(buf, cx, baseY, -16, -9, -9, 16, 0, 48, PALETTE.aptWallTop, PALETTE.aptWallBase, rampHex(PALETTE.aptWallBase, -0.22));
      glowL(-9, 16, -9, 4, 6, PALETTE.aptWallTrim, 0.35);
      glowR(-9, -9, 16, 4, 6, PALETTE.aptWallTrim, 0.35);
      break;

    case 'wall_window':
      drawPrism(buf, cx, baseY, -16, 16, -16, -9, 0, 48, PALETTE.aptWallTop, PALETTE.aptWallBase, PALETTE.shadow);
      drawWallFaceLeft(buf, eBuf, cx, baseY, -16, 16, -9, 0, 4, PALETTE.metalDark);
      glowL(-16, 16, -9, 4, 6, PALETTE.aptWallTrim, 0.35);
      drawWallFaceLeft(buf, eBuf, cx, baseY, -12, 12, -9, 12, 40, PALETTE.ink);
      drawWallFaceLeft(buf, eBuf, cx, baseY, -11, 11, -9, 13, 39, '#121d45');
      drawWallFaceLeft(buf, eBuf, cx, baseY, -10, -4, -9, 13, 27, '#090d1f');
      drawWallFaceLeft(buf, eBuf, cx, baseY, -3, 3, -9, 13, 33, '#0b1129');
      drawWallFaceLeft(buf, eBuf, cx, baseY, 4, 10, -9, 13, 24, '#090d1f');
      glowL(-8, -6, -9, 22, 24, PALETTE.neonCyan, 0.78);
      glowL(-1, 1, -9, 28, 30, PALETTE.neonPink, 0.78);
      glowL(6, 8, -9, 19, 21, PALETTE.neonYellow, 0.78);
      drawWallFaceLeft(buf, eBuf, cx, baseY, -0.5, 0.5, -9, 13, 39, PALETTE.metalDark);
      break;

    case 'wall_street':
      drawPrism(buf, cx, baseY, -16, 16, -16, -7, 0, 56, PALETTE.metalMid, PALETTE.metalDark, PALETTE.ink);
      drawWallFaceLeft(buf, eBuf, cx, baseY, -12, 12, -7, 0, 26, '#171d2e');
      for (let z = 3; z < 25; z += 4) {
        drawWallFaceLeft(buf, eBuf, cx, baseY, -12, 12, -7, z, z + 1, '#2d3752');
      }
      glowL(-14, 14, -7, 28, 31, PALETTE.neonPink, 0.7);
      glowL(-10, 10, -7, 38, 43, PALETTE.neonCyan, 0.65);
      glowL(-8, 6, -7, 46, 48, PALETTE.neonYellow, 0.55);
      break;

    case 'bed':
      stampEllipseShadow(buf, cx, baseY + 6, 22, 11, 0.45);
      drawPrism(buf, cx, baseY, -13, 13, -14, 14, 0, 5, PALETTE.bedFrame, PALETTE.metalDark, PALETTE.ink);
      drawPrism(buf, cx, baseY, -13, 13, -14, -10, 5, 18, PALETTE.metalMid, PALETTE.metalDark, PALETTE.ink);
      glowL(-10, 10, -10, 13, 15, PALETTE.neonYellow, 0.72);
      drawPrism(buf, cx, baseY, -12, 12, -10, 13, 5, 10, PALETTE.bedPillow, '#94a3b8', '#64748b');
      drawPrism(buf, cx, baseY, -12, 12, -2, 13, 5, 12, PALETTE.bedSheet, rampHex(PALETTE.bedSheet, -0.25), rampHex(PALETTE.bedSheet, -0.45));
      drawPrism(buf, cx, baseY, -10, -1, -9, -3, 10, 13, '#e8edf5', '#cbd5e1', '#94a3b8');
      drawPrism(buf, cx, baseY, 1, 10, -9, -3, 10, 13, '#e8edf5', '#cbd5e1', '#94a3b8');
      break;

    case 'terminal':
      stampEllipseShadow(buf, cx, baseY + 6, 16, 8, 0.35);
      drawPrism(buf, cx, baseY, -13, -9, -10, 10, 0, 14, PALETTE.metalDark, PALETTE.ink, PALETTE.ink);
      drawPrism(buf, cx, baseY, 9, 13, -10, 10, 0, 14, PALETTE.metalDark, PALETTE.ink, PALETTE.ink);
      drawPrism(buf, cx, baseY, -14, 14, -11, 11, 13, 16, PALETTE.metalMid, PALETTE.metalDark, PALETTE.ink);
      drawPrism(buf, cx, baseY, -2, 2, -6, -2, 16, 20, PALETTE.metalDark, PALETTE.ink, PALETTE.ink);
      drawPrism(buf, cx, baseY, -11, 11, -8, -4, 20, 34, PALETTE.metalLight, PALETTE.metalMid, PALETTE.metalDark);
      drawWallFaceLeft(buf, eBuf, cx, baseY, -9, 9, -4, 22, 32, PALETTE.ink);
      drawWallFaceLeft(buf, eBuf, cx, baseY, -8, 8, -4, 23, 31, '#063340');
      glowL(-7, 3, -4, 28, 29, PALETTE.neonCyan, 0.85);
      glowL(-7, 6, -4, 25, 26, PALETTE.neonGreen, 0.72);
      glowL(-6, 6, 4, 16, 17, PALETTE.neonPink, 0.65);
      break;

    case 'fridge':
      stampEllipseShadow(buf, cx, baseY + 6, 14, 7, 0.4);
      drawPrism(buf, cx, baseY, -10, 10, -9, 9, 0, 36, PALETTE.metalLight, PALETTE.metalMid, PALETTE.metalDark);
      drawWallFaceLeft(buf, eBuf, cx, baseY, -10, 10, 9, 23, 24, PALETTE.ink);
      glowL(-7, -5, 9, 6, 32, PALETTE.neonCyan, 0.78);
      glowL(5, 7, 9, 28, 30, PALETTE.neonAmber, 0.62);
      break;

    case 'door_to_street':
    case 'door_to_apt': {
      const glow = kind === 'door_to_street' ? PALETTE.neonYellow : PALETTE.neonCyan;
      drawPrism(buf, cx, baseY, -14, 14, -4, 4, 0, 44, PALETTE.metalMid, PALETTE.metalDark, PALETTE.ink);
      drawWallFaceLeft(buf, eBuf, cx, baseY, -9, 9, 4, 0, 37, '#080c1a');
      glowL(-11, -9, 4, 0, 39, glow, 0.82);
      glowL(9, 11, 4, 0, 39, glow, 0.82);
      glowL(-11, 11, 4, 37, 39, glow, 0.82);
      glowL(11, 13, 4, 18, 22, PALETTE.neonGreen, 0.72);
      break;
    }

    case 'ramen_stall':
      stampEllipseShadow(buf, cx, baseY + 7, 24, 12, 0.45);
      drawPrism(buf, cx, baseY, -15, 15, -10, 10, 0, 16, PALETTE.woodWarm, rampHex(PALETTE.woodWarm, -0.25), rampHex(PALETTE.woodWarm, -0.45));
      glowL(-14, 14, 10, 11, 13, PALETTE.neonAmber, 0.68);
      drawPrism(buf, cx, baseY, -14, -12, -9, -7, 16, 38, PALETTE.metalMid, PALETTE.metalDark, PALETTE.ink);
      drawPrism(buf, cx, baseY, 12, 14, -9, -7, 16, 38, PALETTE.metalMid, PALETTE.metalDark, PALETTE.ink);
      // Overhanging canopy extending beyond 1-tile footprint
      drawPrism(buf, cx, baseY, -24, 24, -14, 18, 36, 44, PALETTE.neonPink, rampHex(PALETTE.neonPink, -0.3), PALETTE.aptRugA);
      glowL(-18, -12, 18, 28, 35, PALETTE.neonAmber, 0.85);
      glowL(12, 18, 18, 28, 35, PALETTE.neonAmber, 0.85);
      drawPrism(buf, cx, baseY, -4, 4, 2, 8, 16, 19, PALETTE.crosswalk, '#94a3b8', '#64748b');
      glowL(-2, 2, 8, 18, 19, PALETTE.neonYellow, 0.65);
      drawPrism(buf, cx, baseY, -10, -6, 12, 15, 0, 7, PALETTE.metalLight, PALETTE.metalDark, PALETTE.ink);
      drawPrism(buf, cx, baseY, 6, 10, 12, 15, 0, 7, PALETTE.metalLight, PALETTE.metalDark, PALETTE.ink);
      break;

    case 'vending':
      stampEllipseShadow(buf, cx, baseY + 6, 15, 7.5, 0.42);
      drawPrism(buf, cx, baseY, -11, 11, -9, 9, 0, 38, PALETTE.metalLight, PALETTE.metalMid, PALETTE.metalDark);
      drawWallFaceLeft(buf, eBuf, cx, baseY, -8, 8, 9, 14, 33, PALETTE.ink);
      drawWallFaceLeft(buf, eBuf, cx, baseY, -7, 7, 9, 15, 32, '#07263b', 0.35);
      const cols = [PALETTE.neonPink, PALETTE.neonYellow, PALETTE.neonCyan, PALETTE.neonGreen];
      for (let row = 0; row < 3; row++) {
        for (let col = 0; col < 3; col++) {
          glowL(-6 + col * 4.5, -3 + col * 4.5, 9, 17 + row * 5, 20 + row * 5, cols[(row + col) % cols.length], 0.58);
        }
      }
      drawWallFaceLeft(buf, eBuf, cx, baseY, -7, 7, 9, 4, 9, PALETTE.ink);
      break;

    case 'streetlamp':
      stampEllipseShadow(buf, cx, baseY + 6, 9, 4.5, 0.4);
      drawPrism(buf, cx, baseY, -4, 4, -4, 4, 0, 5, PALETTE.metalMid, PALETTE.metalDark, PALETTE.ink);
      fillRectPx(buf, cx - 2, baseY - 76, 4, 62, PALETTE.metalDark);
      fillRectPx(buf, cx - 1, baseY - 76, 1, 62, PALETTE.metalLight);
      fillRectPx(buf, cx - 2, baseY - 76, 18, 3, PALETTE.metalMid);
      fillRectPx(buf, cx + 9, baseY - 73, 7, 3, PALETTE.neonYellow);
      hasEmissive = true;
      stampGlowHalo(eBuf, cx + 6, baseY - 75, 13, 8, PALETTE.neonYellow, 0.85);
      fillPolyPx(
        eBuf,
        [
          [cx + 8, baseY - 68],
          [cx + 18, baseY - 68],
          [cx + 44, baseY + 10],
          [cx - 20, baseY + 10]
        ],
        PALETTE.neonYellow,
        0
      );
      break;

    case 'holo_sign':
      stampEllipseShadow(buf, cx, baseY + 6, 10, 5, 0.4);
      drawPrism(buf, cx, baseY, -5, 5, -5, 5, 0, 6, PALETTE.metalDark, PALETTE.ink, PALETTE.ink);
      fillRectPx(buf, cx - 2, baseY - 50, 4, 38, PALETTE.metalMid);
      fillRectPx(buf, cx - 26, baseY - 78, 52, 28, PALETTE.neonPink);
      for (let sy = 0; sy < 28; sy += 2) {
        fillRectPx(buf, cx - 26, baseY - 78 + sy, 52, 1, 'rgba(26, 19, 41, 0.38)');
      }
      fillRectPx(buf, cx - 20, baseY - 70, 40, 4, PALETTE.neonCyan);
      fillRectPx(buf, cx - 14, baseY - 60, 28, 3, PALETTE.neonYellow);
      hasEmissive = true;
      stampGlowHalo(eBuf, cx - 28, baseY - 80, 56, 32, PALETTE.neonPink, 0.65);
      break;
  }

  return {
    tex: bufferToTexture(buf),
    emissive: hasEmissive ? bufferToTexture(eBuf) : undefined
  };
}

export function bakeDecalStamp(kind: DecalKind): Texture {
  const buf = createPixelBuffer(96, 48);
  const cx = 48;
  const cy = 24;

  switch (kind) {
    case 'rug_shadow':
      fillPolyPx(buf, [[cx, 8], [cx + 42, cy], [cx, 40], [cx - 42, cy]], '#100c20', -0.4);
      break;
    case 'cable_strip':
      fillRectPx(buf, 16, 28, 64, 3, PALETTE.ink);
      fillRectPx(buf, 20, 29, 24, 1, PALETTE.neonCyan);
      fillRectPx(buf, 48, 29, 22, 1, PALETTE.neonPink);
      break;
    case 'neon_spill_cyan':
      stampEllipseShadow(buf, cx, cy, 34, 14, 0.16);
      break;
    case 'neon_spill_pink':
      stampEllipseShadow(buf, cx, cy, 34, 14, 0.16);
      break;
    case 'neon_spill_yellow':
      stampEllipseShadow(buf, cx, cy, 34, 14, 0.16);
      break;
    case 'puddle_ripple':
      stampEllipseShadow(buf, cx, cy, 22, 10, 0.25);
      break;
    case 'trash_bag':
      stampEllipseShadow(buf, cx, cy + 4, 10, 4, 0.4);
      fillRectPx(buf, cx - 8, cy - 4, 16, 9, '#232a42');
      fillRectPx(buf, cx - 6, cy - 3, 6, 4, '#3d4a73');
      break;
    case 'flyer_scatter':
      fillRectPx(buf, cx - 10, cy - 2, 5, 3, PALETTE.neonYellow);
      fillRectPx(buf, cx + 3, cy + 1, 6, 3, PALETTE.neonCyan);
      fillRectPx(buf, cx - 2, cy - 5, 4, 3, PALETTE.neonPink);
      break;
  }

  return bufferToTexture(buf);
}
