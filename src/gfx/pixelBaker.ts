import { Texture } from 'pixi.js';
import { PALETTE } from '../config/palette';
import { TILE_H, TILE_W } from '../config/constants';
import type { PropKind, TileKind } from '../types';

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

/** Deterministic PRNG so every baked asset is reproducible and crisp. */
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

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const n = parseInt(clean, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function rgbStr(r: number, g: number, b: number, a = 1): string {
  const cr = Math.max(0, Math.min(255, Math.round(r)));
  const cg = Math.max(0, Math.min(255, Math.round(g)));
  const cb = Math.max(0, Math.min(255, Math.round(b)));
  return a >= 1 ? `rgb(${cr},${cg},${cb})` : `rgba(${cr},${cg},${cb},${a})`;
}

function shadeHex(hex: string, factor: number, alpha = 1): string {
  const [r, g, b] = hexToRgb(hex);
  return rgbStr(r * factor, g * factor, b * factor, alpha);
}

/** 2×2 Bayer threshold matrix for classic pixel-art dithering. */
const BAYER2 = [
  [0, 2],
  [3, 1]
];

function ditherPick(x: number, y: number, ratio: number): boolean {
  const b = (BAYER2[y & 1][x & 1] + 0.5) / 4;
  return ratio > b;
}

/** True pixel-aligned check for whether (x, y) lies inside a 2:1 iso diamond. */
function inDiamond(x: number, y: number, cx: number, topY: number, w: number, h: number): boolean {
  const cy = topY + h / 2;
  const dx = Math.abs(x - cx) / (w / 2);
  const dy = Math.abs(y - cy) / (h / 2);
  return dx + dy <= 1.0;
}

/**
 * Pixel-by-pixel isometric tile renderer (high-density 1px rasterization).
 * Every pixel is computed individually with mortar lines, micro-grime, wet puddles,
 * specular highlights, and Bayer dithering.
 */
function bakeTile(kind: TileKind): Texture {
  const [canvas, ctx] = createCanvas(TILE_W, TILE_H);
  const cx = TILE_W / 2;
  const rand = mulberry32(kind.length * 1337 + kind.charCodeAt(0) * 97);

  if (kind === 'void') {
    return toNearestTexture(canvas);
  }

  for (let y = 0; y < TILE_H; y++) {
    for (let x = 0; x < TILE_W; x++) {
      if (!inDiamond(x + 0.5, y + 0.5, cx, 0, TILE_W, TILE_H)) continue;

      const u = (x - cx) / (TILE_W / 2) + (y - TILE_H / 2) / (TILE_H / 2);
      const v = (y - TILE_H / 2) / (TILE_H / 2) - (x - cx) / (TILE_W / 2);
      const edgeDist = 1 - (Math.abs(x + 0.5 - cx) / (TILE_W / 2) + Math.abs(y + 0.5 - TILE_H / 2) / (TILE_H / 2));
      const n = rand();

      let color: string = PALETTE.aptFloorA;

      if (kind === 'floor_apt') {
        // Brushed modular apartment steel-slate plates with seam bevels
        const plateEdge = Math.abs(u % 0.5) < 0.06 || Math.abs(v % 0.5) < 0.06;
        const checker = ((Math.floor(u * 2) + Math.floor(v * 2)) & 1) === 0;
        const base = checker ? PALETTE.aptFloorA : PALETTE.aptFloorB;
        if (edgeDist < 0.07) {
          color = PALETTE.ink;
        } else if (plateEdge) {
          color = shadeHex(base, 0.72);
        } else if (n > 0.92) {
          color = shadeHex(PALETTE.aptFloorHi, 1.08);
        } else if (n < 0.08) {
          color = shadeHex(base, 0.85);
        } else {
          // Subtle diagonal sheen
          const sheen = ditherPick(x, y, 0.25 + (y / TILE_H) * 0.2);
          color = sheen ? shadeHex(base, 1.07) : base;
        }
        // Corner rivets
        if (edgeDist > 0.12 && edgeDist < 0.18 && (x === 16 || x === 47 || y === 8 || y === 23)) {
          color = PALETTE.metalLight;
        }
      } else if (kind === 'floor_apt_rug') {
        const isBorder = edgeDist < 0.14 && edgeDist >= 0.06;
        const isOuter = edgeDist < 0.06;
        const weave = ((x + y) & 1) === 0;
        if (isOuter) {
          color = PALETTE.ink;
        } else if (isBorder) {
          color = (x + y) % 4 === 0 ? PALETTE.neonYellow : PALETTE.neonPink;
        } else {
          const pattern = ((Math.floor(u * 4) + Math.floor(v * 4)) & 1) === 0;
          const base = pattern ? PALETTE.aptRugA : PALETTE.aptRugB;
          color = weave ? shadeHex(base, 1.08) : shadeHex(base, 0.9);
          if (n > 0.94) color = shadeHex(PALETTE.neonPink, 0.75);
        }
      } else if (kind === 'floor_street') {
        // Gritty wet Night City asphalt with specular neon reflections & micro-cracks
        const isPuddle =
          (x - 24) * (x - 24) * 0.35 + (y - 17) * (y - 17) < 42 ||
          (x - 42) * (x - 42) * 0.4 + (y - 12) * (y - 12) < 20;
        if (edgeDist < 0.04) {
          color = shadeHex(PALETTE.asphaltA, 0.75);
        } else if (isPuddle) {
          // Wet reflection band
          const refl = (x + y * 2) % 7 === 0 ? PALETTE.neonCyan : (x + y) % 9 === 0 ? PALETTE.neonPink : PALETTE.asphaltWet;
          color = n > 0.82 ? shadeHex(refl, 0.65) : shadeHex(PALETTE.asphaltWet, 0.9 + n * 0.25);
        } else if (n > 0.95) {
          color = PALETTE.metalMid;
        } else if (n < 0.14) {
          color = shadeHex(PALETTE.asphaltA, 0.78);
        } else {
          color = ditherPick(x, y, 0.35) ? PALETTE.asphaltB : PALETTE.asphaltA;
        }
      } else if (kind === 'floor_crosswalk') {
        const stripe = Math.floor(y / 5) % 2 === 0 && x > 14 && x < 50;
        if (edgeDist < 0.04) {
          color = PALETTE.ink;
        } else if (stripe) {
          // Worn painted crosswalk stripe
          color = n < 0.18 ? shadeHex(PALETTE.crosswalk, 0.65) : shadeHex(PALETTE.crosswalk, 0.95);
        } else {
          color = n < 0.12 ? PALETTE.asphaltA : PALETTE.asphaltB;
        }
      } else if (kind === 'floor_sidewalk') {
        const curb = edgeDist < 0.08;
        const seam = (x + y) % 16 === 0 || (x - y + 64) % 16 === 0;
        if (edgeDist < 0.04) {
          color = PALETTE.ink;
        } else if (curb) {
          color = y > TILE_H / 2 ? shadeHex(PALETTE.sidewalkA, 0.72) : shadeHex(PALETTE.sidewalkB, 1.15);
        } else if (seam) {
          color = shadeHex(PALETTE.sidewalkA, 0.7);
        } else {
          const base = ditherPick(x, y, 0.48) ? PALETTE.sidewalkB : PALETTE.sidewalkA;
          color = n > 0.92 ? shadeHex(base, 1.14) : n < 0.08 ? shadeHex(base, 0.86) : base;
        }
      }

      ctx.fillStyle = color;
      ctx.fillRect(x, y, 1, 1);
    }
  }

  return toNearestTexture(canvas);
}

/**
 * Draws a richly textured pixel-by-pixel isometric box onto a canvas,
 * complete with panel seams, edge bevel highlights, AO shadows, and micro-noise.
 */
function paintTexturedIsoBox(
  ctx: CanvasRenderingContext2D,
  cx: number,
  baseY: number,
  w: number,
  h: number,
  heightPx: number,
  topHex: string,
  leftHex: string,
  rightHex: string,
  seed: number,
  panelStep = 8
): void {
  const rand = mulberry32(seed);
  const topY = baseY - h - heightPx;
  const hw = w / 2;
  const hh = h / 2;

  const minX = Math.floor(cx - hw);
  const maxX = Math.ceil(cx + hw);
  const minY = Math.floor(topY);
  const maxY = Math.ceil(baseY);

  for (let y = minY; y <= maxY; y++) {
    for (let x = minX; x <= maxX; x++) {
      const n = rand();

      // Top face
      if (inDiamond(x + 0.5, y + 0.5, cx, topY, w, h)) {
        const edge = 1 - (Math.abs(x + 0.5 - cx) / hw + Math.abs(y + 0.5 - (topY + hh)) / hh);
        if (edge < 0.05) {
          ctx.fillStyle = PALETTE.ink;
        } else if (edge < 0.11) {
          ctx.fillStyle = shadeHex(topHex, 1.18);
        } else {
          const seam = (Math.floor(x + y) % panelStep === 0 || Math.floor(x - y + 200) % panelStep === 0) && n > 0.35;
          const base = ditherPick(x, y, 0.45) ? shadeHex(topHex, 1.05) : topHex;
          ctx.fillStyle = seam ? shadeHex(base, 0.82) : n > 0.94 ? shadeHex(base, 1.12) : n < 0.06 ? shadeHex(base, 0.88) : base;
        }
        ctx.fillRect(x, y, 1, 1);
        continue;
      }

      // Left face
      if (x >= cx - hw && x < cx) {
        const t = (x - (cx - hw)) / hw; // 0 at left edge, 1 at center seam
        const faceTop = topY + hh + t * hh;
        const faceBot = baseY - hh + t * hh;
        if (y >= faceTop && y <= faceBot) {
          const vRatio = (y - faceTop) / Math.max(1, faceBot - faceTop); // 0 top, 1 bottom
          const isOutline = x === Math.floor(cx - hw) || y >= faceBot - 1;
          const isPanel = Math.floor(y - faceTop) % panelStep === 0 || Math.floor(x) % panelStep === 0;
          if (isOutline) {
            ctx.fillStyle = PALETTE.ink;
          } else if (vRatio < 0.08) {
            ctx.fillStyle = shadeHex(leftHex, 1.15);
          } else if (vRatio > 0.82) {
            // Ambient occlusion near floor
            ctx.fillStyle = shadeHex(leftHex, 0.72);
          } else if (isPanel && n > 0.45) {
            ctx.fillStyle = shadeHex(leftHex, 0.82);
          } else {
            const dither = ditherPick(x, y, 0.35 + vRatio * 0.2);
            ctx.fillStyle = dither ? shadeHex(leftHex, 0.94) : n > 0.94 ? shadeHex(leftHex, 1.12) : leftHex;
          }
          ctx.fillRect(x, y, 1, 1);
        }
      }

      // Right face (shadow side)
      if (x >= cx && x <= cx + hw) {
        const t = (x - cx) / hw; // 0 at center seam, 1 at right edge
        const faceTop = topY + h - t * hh;
        const faceBot = baseY - t * hh;
        if (y >= faceTop && y <= faceBot) {
          const vRatio = (y - faceTop) / Math.max(1, faceBot - faceTop);
          const isOutline = x === Math.ceil(cx + hw) || x === Math.floor(cx) || y >= faceBot - 1;
          const isPanel = Math.floor(y - faceTop) % panelStep === 0 || Math.floor(x) % panelStep === 0;
          if (isOutline) {
            ctx.fillStyle = PALETTE.ink;
          } else if (vRatio > 0.82) {
            ctx.fillStyle = shadeHex(rightHex, 0.68);
          } else if (isPanel && n > 0.4) {
            ctx.fillStyle = shadeHex(rightHex, 0.8);
          } else {
            const dither = ditherPick(x, y, 0.3 + vRatio * 0.25);
            ctx.fillStyle = dither ? shadeHex(rightHex, 0.9) : rightHex;
          }
          ctx.fillRect(x, y, 1, 1);
        }
      }
    }
  }
}

function paintGlowRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  color: string
): void {
  // Outer soft pixel halo
  ctx.fillStyle = shadeHex(color, 1, 0.16);
  ctx.fillRect(x - 2, y - 2, w + 4, h + 4);
  ctx.fillStyle = shadeHex(color, 1, 0.32);
  ctx.fillRect(x - 1, y - 1, w + 2, h + 2);
  // Core neon
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, h);
  // Hot white inner specular
  ctx.fillStyle = 'rgba(255,255,255,0.65)';
  ctx.fillRect(x + 1, y + 1, Math.max(1, w - 2), 1);
}

export interface BakedAssets {
  tiles: Record<TileKind, Texture>;
  props: Record<PropKind, Texture>;
  playerFrames: Texture[];
}

function bakeProp(kind: PropKind): Texture {
  const w = 64;
  const h = 96;
  const cx = w / 2;
  const baseY = h - 4;
  const [canvas, ctx] = createCanvas(w, h);

  switch (kind) {
    case 'wall_apt':
      paintTexturedIsoBox(ctx, cx, baseY, 64, 32, 48, PALETTE.aptWallTop, PALETTE.aptWallBase, PALETTE.shadow, 101, 10);
      // Exposed conduit pipes & hazard stripe trim
      ctx.fillStyle = PALETTE.metalDark;
      ctx.fillRect(cx - 26, baseY - 56, 2, 34);
      ctx.fillRect(cx - 22, baseY - 56, 1, 34);
      for (let i = 0; i < 24; i += 4) {
        ctx.fillStyle = i % 8 === 0 ? PALETTE.aptWallTrim : PALETTE.ink;
        ctx.fillRect(cx - 28 + i, baseY - 22, 2, 3);
      }
      // Subtle vent grille
      ctx.fillStyle = PALETTE.ink;
      ctx.fillRect(cx + 8, baseY - 40, 12, 8);
      for (let vy = 0; vy < 8; vy += 2) {
        ctx.fillStyle = PALETTE.metalMid;
        ctx.fillRect(cx + 9, baseY - 39 + vy, 10, 1);
      }
      break;

    case 'wall_window':
      paintTexturedIsoBox(ctx, cx, baseY, 64, 32, 48, PALETTE.aptWallTop, PALETTE.aptWallBase, PALETTE.shadow, 202, 10);
      // Deep skyline night window with glowing city silhouettes
      ctx.fillStyle = PALETTE.ink;
      ctx.fillRect(cx - 24, baseY - 49, 22, 26);
      for (let wy = 0; wy < 22; wy++) {
        for (let wx = 0; wx < 18; wx++) {
          const sky = wy < 10 ? '#0d1b3d' : '#1b1442';
          ctx.fillStyle = sky;
          ctx.fillRect(cx - 22 + wx, baseY - 47 + wy, 1, 1);
        }
      }
      // Distant megabuilding silhouettes & lit windows
      ctx.fillStyle = '#0a0e1f';
      ctx.fillRect(cx - 22, baseY - 39, 6, 14);
      ctx.fillRect(cx - 15, baseY - 44, 5, 19);
      ctx.fillRect(cx - 9, baseY - 35, 5, 10);
      paintGlowRect(ctx, cx - 20, baseY - 36, 2, 1, PALETTE.neonCyan);
      paintGlowRect(ctx, cx - 13, baseY - 41, 2, 1, PALETTE.neonPink);
      paintGlowRect(ctx, cx - 13, baseY - 37, 2, 1, PALETTE.neonYellow);
      // Rain streaks on glass
      ctx.fillStyle = 'rgba(0, 240, 255, 0.35)';
      ctx.fillRect(cx - 18, baseY - 44, 1, 5);
      ctx.fillRect(cx - 10, baseY - 42, 1, 6);
      break;

    case 'wall_street':
      paintTexturedIsoBox(ctx, cx, baseY, 64, 32, 56, PALETTE.metalMid, PALETTE.metalDark, PALETTE.ink, 303, 9);
      // Shuttered storefront slats
      for (let sy = 0; sy < 16; sy += 2) {
        ctx.fillStyle = sy % 4 === 0 ? '#1b2130' : '#262f42';
        ctx.fillRect(cx - 20, baseY - 28 + sy, 16, 1);
      }
      // Dual glowing neon wall ads
      paintGlowRect(ctx, cx - 22, baseY - 50, 18, 5, PALETTE.neonPink);
      paintGlowRect(ctx, cx + 6, baseY - 42, 14, 4, PALETTE.neonCyan);
      ctx.fillStyle = PALETTE.neonYellow;
      ctx.fillRect(cx + 8, baseY - 34, 10, 2);
      break;

    case 'bed':
      // Base bed frame
      paintTexturedIsoBox(ctx, cx, baseY, 54, 27, 14, PALETTE.bedSheet, PALETTE.bedFrame, PALETTE.ink, 404, 7);
      // Rumpled blanket folds
      for (let i = 0; i < 18; i += 4) {
        ctx.fillStyle = shadeHex(PALETTE.bedSheet, 0.78);
        ctx.fillRect(cx - 12 + i, baseY - 28 + (i % 3), 12, 1);
      }
      // Pillows
      paintTexturedIsoBox(ctx, cx - 10, baseY - 12, 22, 11, 6, PALETTE.bedPillow, PALETTE.metalLight, PALETTE.metalMid, 405, 5);
      // Glowing cybernetic strip on headboard
      paintGlowRect(ctx, cx + 5, baseY - 22, 9, 2, PALETTE.neonYellow);
      break;

    case 'terminal':
      paintTexturedIsoBox(ctx, cx, baseY, 44, 22, 18, PALETTE.metalMid, PALETTE.metalDark, PALETTE.ink, 505, 6);
      // Keyboard deck
      ctx.fillStyle = PALETTE.ink;
      ctx.fillRect(cx - 12, baseY - 26, 20, 5);
      for (let kx = 0; kx < 18; kx += 2) {
        ctx.fillStyle = kx % 4 === 0 ? PALETTE.neonCyan : PALETTE.metalLight;
        ctx.fillRect(cx - 11 + kx, baseY - 25, 1, 1);
        ctx.fillRect(cx - 10 + kx, baseY - 23, 1, 1);
      }
      // Monitor housing & glowing code screen
      paintTexturedIsoBox(ctx, cx, baseY - 18, 28, 14, 18, PALETTE.metalLight, PALETTE.metalDark, PALETTE.ink, 506, 5);
      paintGlowRect(ctx, cx - 11, baseY - 38, 14, 11, PALETTE.neonCyan);
      ctx.fillStyle = PALETTE.ink;
      ctx.fillRect(cx - 10, baseY - 37, 12, 9);
      ctx.fillStyle = PALETTE.neonGreen;
      ctx.fillRect(cx - 9, baseY - 35, 7, 1);
      ctx.fillRect(cx - 9, baseY - 33, 9, 1);
      ctx.fillRect(cx - 9, baseY - 31, 4, 1);
      ctx.fillStyle = PALETTE.neonPink;
      ctx.fillRect(cx - 9, baseY - 29, 6, 1);
      break;

    case 'fridge':
      paintTexturedIsoBox(ctx, cx, baseY, 36, 18, 40, PALETTE.metalLight, PALETTE.metalMid, PALETTE.metalDark, 606, 7);
      // Door seam & glowing coolant strip
      ctx.fillStyle = PALETTE.ink;
      ctx.fillRect(cx - 14, baseY - 30, 14, 1);
      paintGlowRect(ctx, cx - 11, baseY - 42, 3, 18, PALETTE.neonCyan);
      ctx.fillStyle = PALETTE.neonAmber;
      ctx.fillRect(cx + 4, baseY - 40, 4, 2);
      break;

    case 'door_to_street':
    case 'door_to_apt': {
      const glow = kind === 'door_to_street' ? PALETTE.neonYellow : PALETTE.neonCyan;
      paintTexturedIsoBox(ctx, cx, baseY, 46, 23, 44, PALETTE.metalMid, PALETTE.metalDark, PALETTE.ink, 707, 8);
      paintGlowRect(ctx, cx - 14, baseY - 52, 2, 34, glow);
      paintGlowRect(ctx, cx + 12, baseY - 52, 2, 34, glow);
      paintGlowRect(ctx, cx - 14, baseY - 52, 28, 2, glow);
      // Security keypad
      ctx.fillStyle = PALETTE.ink;
      ctx.fillRect(cx + 15, baseY - 34, 4, 6);
      ctx.fillStyle = PALETTE.neonGreen;
      ctx.fillRect(cx + 16, baseY - 33, 2, 2);
      break;
    }

    case 'ramen_stall':
      // Wooden counter
      paintTexturedIsoBox(ctx, cx, baseY, 58, 29, 20, PALETTE.woodWarm, PALETTE.metalDark, PALETTE.ink, 808, 6);
      // Striped neon canopy
      paintTexturedIsoBox(ctx, cx, baseY - 34, 60, 30, 10, PALETTE.neonPink, PALETTE.aptRugA, PALETTE.ink, 809, 8);
      // Support poles
      ctx.fillStyle = PALETTE.metalMid;
      ctx.fillRect(cx - 24, baseY - 42, 2, 22);
      ctx.fillRect(cx + 22, baseY - 42, 2, 22);
      // Glowing paper lanterns
      paintGlowRect(ctx, cx - 19, baseY - 36, 5, 7, PALETTE.neonAmber);
      paintGlowRect(ctx, cx + 13, baseY - 36, 5, 7, PALETTE.neonAmber);
      // Steaming ramen bowls on counter
      ctx.fillStyle = PALETTE.crosswalk;
      ctx.fillRect(cx - 6, baseY - 26, 8, 3);
      ctx.fillStyle = PALETTE.neonYellow;
      ctx.fillRect(cx - 5, baseY - 27, 6, 1);
      ctx.fillStyle = 'rgba(255,255,255,0.6)';
      ctx.fillRect(cx - 3, baseY - 30, 1, 2);
      ctx.fillRect(cx - 1, baseY - 32, 1, 2);
      break;

    case 'vending':
      paintTexturedIsoBox(ctx, cx, baseY, 40, 20, 42, PALETTE.metalLight, PALETTE.metalDark, PALETTE.ink, 909, 7);
      // Lit product display window
      paintGlowRect(ctx, cx - 13, baseY - 48, 14, 24, PALETTE.neonCyan);
      ctx.fillStyle = PALETTE.ink;
      ctx.fillRect(cx - 12, baseY - 47, 12, 22);
      // Tiny colorful drink cans inside
      const canColors = [PALETTE.neonPink, PALETTE.neonYellow, PALETTE.neonGreen, PALETTE.neonCyan];
      for (let row = 0; row < 4; row++) {
        for (let col = 0; col < 4; col++) {
          ctx.fillStyle = canColors[(row + col) % canColors.length];
          ctx.fillRect(cx - 11 + col * 3, baseY - 45 + row * 5, 2, 3);
        }
      }
      // Dispense slot
      ctx.fillStyle = PALETTE.ink;
      ctx.fillRect(cx - 12, baseY - 20, 12, 6);
      break;

    case 'streetlamp':
      // Base plinth
      paintTexturedIsoBox(ctx, cx, baseY, 16, 8, 6, PALETTE.metalMid, PALETTE.metalDark, PALETTE.ink, 950, 4);
      // Steel pole
      ctx.fillStyle = PALETTE.metalDark;
      ctx.fillRect(cx - 2, baseY - 70, 4, 60);
      ctx.fillStyle = PALETTE.metalLight;
      ctx.fillRect(cx - 1, baseY - 70, 1, 60);
      // Arm & glowing sodium/neon lamp head
      ctx.fillStyle = PALETTE.metalMid;
      ctx.fillRect(cx - 2, baseY - 70, 17, 4);
      paintGlowRect(ctx, cx + 8, baseY - 66, 7, 4, PALETTE.neonYellow);
      // Faint light cone
      ctx.fillStyle = 'rgba(252, 238, 10, 0.08)';
      ctx.beginPath();
      ctx.moveTo(cx + 8, baseY - 62);
      ctx.lineTo(cx + 15, baseY - 62);
      ctx.lineTo(cx + 26, baseY - 8);
      ctx.lineTo(cx - 4, baseY - 8);
      ctx.closePath();
      ctx.fill();
      break;

    case 'holo_sign':
      paintTexturedIsoBox(ctx, cx, baseY, 16, 8, 8, PALETTE.metalDark, PALETTE.ink, PALETTE.ink, 960, 4);
      ctx.fillStyle = PALETTE.metalMid;
      ctx.fillRect(cx - 2, baseY - 48, 4, 38);
      // Translucent holographic billboard with scanlines
      paintGlowRect(ctx, cx - 20, baseY - 70, 40, 24, PALETTE.neonPink);
      for (let sy = 0; sy < 24; sy += 2) {
        ctx.fillStyle = 'rgba(7, 8, 15, 0.32)';
        ctx.fillRect(cx - 20, baseY - 70 + sy, 40, 1);
      }
      ctx.fillStyle = PALETTE.neonCyan;
      ctx.fillRect(cx - 16, baseY - 64, 32, 3);
      ctx.fillRect(cx - 12, baseY - 56, 24, 3);
      ctx.fillStyle = PALETTE.neonYellow;
      ctx.fillRect(cx - 8, baseY - 50, 16, 2);
      break;
  }

  return toNearestTexture(canvas);
}

/**
 * Higher-density 32×48 cyberpunk character sprite with rim lighting,
 * jacket collar, cybernetic seam lines, shaded hair, and animated stride.
 */
function bakePlayerFrame(stepOffset: number): Texture {
  const w = 32;
  const h = 48;
  const [canvas, ctx] = createCanvas(w, h);
  const cx = 16;

  // Soft oval ground shadow
  for (let sy = 0; sy < 6; sy++) {
    for (let sx = 0; sx < 18; sx++) {
      const dx = (sx - 8.5) / 8.5;
      const dy = (sy - 2.5) / 2.5;
      if (dx * dx + dy * dy <= 1) {
        ctx.fillStyle = 'rgba(0, 0, 0, 0.42)';
        ctx.fillRect(cx - 9 + sx, 40 + sy, 1, 1);
      }
    }
  }

  // Boots with glowing neon heel accents
  ctx.fillStyle = PALETTE.ink;
  ctx.fillRect(cx - 7, 36 + stepOffset, 6, 6);
  ctx.fillRect(cx + 1, 36 - stepOffset, 6, 6);
  ctx.fillStyle = PALETTE.boots;
  ctx.fillRect(cx - 6, 37 + stepOffset, 4, 3);
  ctx.fillRect(cx + 2, 37 - stepOffset, 4, 3);
  ctx.fillStyle = PALETTE.neonCyan;
  ctx.fillRect(cx - 6, 40 + stepOffset, 4, 1);
  ctx.fillRect(cx + 2, 40 - stepOffset, 4, 1);

  // Shaded tech-pants
  ctx.fillStyle = PALETTE.pants;
  ctx.fillRect(cx - 6, 26, 5, 11);
  ctx.fillRect(cx + 1, 26, 5, 11);
  ctx.fillStyle = shadeHex(PALETTE.pants, 1.35);
  ctx.fillRect(cx - 5, 27, 2, 8);
  ctx.fillRect(cx + 2, 27, 2, 8);

  // High-collar Cyberpunk 2077 Samurai-style yellow jacket
  ctx.fillStyle = PALETTE.ink;
  ctx.fillRect(cx - 9, 13, 18, 15);
  ctx.fillStyle = PALETTE.jacket;
  ctx.fillRect(cx - 8, 14, 16, 13);
  // Shaded lower torso & arms
  ctx.fillStyle = PALETTE.jacketShade;
  ctx.fillRect(cx - 8, 22, 16, 5);
  ctx.fillRect(cx - 8, 16, 2, 9);
  ctx.fillRect(cx + 6, 16, 2, 9);
  // Glowing cyan collar & chest stripe
  ctx.fillStyle = PALETTE.neonCyan;
  ctx.fillRect(cx - 4, 14, 8, 2);
  ctx.fillRect(cx - 2, 17, 4, 8);
  ctx.fillStyle = PALETTE.ink;
  ctx.fillRect(cx - 1, 17, 2, 8);
  // Rim highlight
  ctx.fillStyle = '#ffffa8';
  ctx.fillRect(cx - 8, 14, 16, 1);

  // Head & shaded skin
  ctx.fillStyle = PALETTE.ink;
  ctx.fillRect(cx - 6, 5, 12, 10);
  ctx.fillStyle = PALETTE.skin;
  ctx.fillRect(cx - 5, 6, 10, 8);
  ctx.fillStyle = shadeHex(PALETTE.skin, 0.85);
  ctx.fillRect(cx + 2, 6, 3, 8);

  // Layered neon cyan hair
  ctx.fillStyle = PALETTE.hair;
  ctx.fillRect(cx - 6, 3, 12, 5);
  ctx.fillRect(cx - 6, 7, 3, 5);
  ctx.fillStyle = '#a0fbff';
  ctx.fillRect(cx - 5, 3, 6, 2);

  // Glowing pink cyber-visor
  ctx.fillStyle = PALETTE.neonPink;
  ctx.fillRect(cx - 4, 9, 8, 2);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(cx - 3, 9, 2, 1);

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

  const tiles = {} as Record<TileKind, Texture>;
  for (const k of tileKinds) tiles[k] = bakeTile(k);

  const props = {} as Record<PropKind, Texture>;
  for (const k of propKinds) props[k] = bakeProp(k);

  const playerFrames = [bakePlayerFrame(0), bakePlayerFrame(2), bakePlayerFrame(-2)];

  return { tiles, props, playerFrames };
}
