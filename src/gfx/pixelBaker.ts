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

function shade(hex: string, factor: number, alpha = 1): string {
  const [r, g, b] = hexToRgb(hex);
  return rgbStr(r * factor, g * factor, b * factor, alpha);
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

/**
 * Draw a solid shaded polygon in true 2:1 isometric coordinates.
 * Helps build non-blocky silhouettes (chairs, lamps, canopies, angled monitors).
 */
function fillPoly(ctx: CanvasRenderingContext2D, pts: Array<[number, number]>, color: string, outline?: string): void {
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

/**
 * Project a 3D box (gx, gy, gz in tile-pixel units) into the prop's 2D canvas.
 * origin (0,0,0) maps to (cx, baseY - TILE_H/2).
 * +X goes down-right (1, 0.5), +Y goes down-left (-1, 0.5), +Z goes straight up (0, -1).
 */
function isoProj(cx: number, baseY: number, lx: number, ly: number, lz: number): [number, number] {
  const oy = baseY - TILE_H / 2;
  return [
    Math.round(cx + (lx - ly)),
    Math.round(oy + (lx + ly) * 0.5 - lz)
  ];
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
  const p000 = isoProj(cx, baseY, x0, y0, z0);
  const p100 = isoProj(cx, baseY, x1, y0, z0);
  const p110 = isoProj(cx, baseY, x1, y1, z0);
  const p010 = isoProj(cx, baseY, x0, y1, z0);

  const p001 = isoProj(cx, baseY, x0, y0, z1);
  const p101 = isoProj(cx, baseY, x1, y0, z1);
  const p111 = isoProj(cx, baseY, x1, y1, z1);
  const p011 = isoProj(cx, baseY, x0, y1, z1);

  // Left-facing (+Y side)
  fillPoly(ctx, [p010, p110, p111, p011], leftHex, outline);
  // Right-facing (+X side)
  fillPoly(ctx, [p100, p110, p111, p101], rightHex, outline);
  // Top face (+Z)
  fillPoly(ctx, [p001, p101, p111, p011], topHex, outline);

  // Keep unused-var linters happy if needed
  void p000;
}

/**
 * Draw a glowing skewed quad mapped onto the RIGHT (+X) or LEFT (+Y) wall plane
 * so windows, screens, doors, and neon signs actually follow the isometric perspective!
 */
function drawIsoDecalLeft(
  ctx: CanvasRenderingContext2D,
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
  const a = isoProj(cx, baseY, x0, yPlane, z0);
  const b = isoProj(cx, baseY, x1, yPlane, z0);
  const c = isoProj(cx, baseY, x1, yPlane, z1);
  const d = isoProj(cx, baseY, x0, yPlane, z1);
  if (glowAlpha > 0) {
    ctx.save();
    ctx.globalAlpha = glowAlpha;
    fillPoly(ctx, [[a[0] - 2, a[1] + 2], [b[0] + 2, b[1] + 2], [c[0] + 2, c[1] - 2], [d[0] - 2, d[1] - 2]], color);
    ctx.restore();
  }
  fillPoly(ctx, [a, b, c, d], color);
}

function drawIsoDecalRight(
  ctx: CanvasRenderingContext2D,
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
  const a = isoProj(cx, baseY, xPlane, y0, z0);
  const b = isoProj(cx, baseY, xPlane, y1, z0);
  const c = isoProj(cx, baseY, xPlane, y1, z1);
  const d = isoProj(cx, baseY, xPlane, y0, z1);
  if (glowAlpha > 0) {
    ctx.save();
    ctx.globalAlpha = glowAlpha;
    fillPoly(ctx, [[a[0] - 2, a[1] + 2], [b[0] + 2, b[1] + 2], [c[0] + 2, c[1] - 2], [d[0] - 2, d[1] - 2]], color);
    ctx.restore();
  }
  fillPoly(ctx, [a, b, c, d], color);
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
        // Warm-cool balanced slate floor panels with crisp subtle bevels
        const seam = Math.abs(u % 1) < 0.05 || Math.abs(v % 1) < 0.05;
        if (edge < 0.04) {
          color = shade(PALETTE.aptFloorA, 0.72);
        } else if (seam) {
          color = shade(PALETTE.aptFloorA, 0.8);
        } else {
          const base = bayer(x, y, 0.35) ? PALETTE.aptFloorB : PALETTE.aptFloorA;
          color = n > 0.94 ? shade(base, 1.1) : n < 0.06 ? shade(base, 0.9) : base;
        }
      } else if (kind === 'floor_apt_rug') {
        const trim = edge < 0.14 && edge >= 0.06;
        if (edge < 0.05) {
          color = shade(PALETTE.aptRugA, 0.65);
        } else if (trim) {
          color = (x + y) % 6 === 0 ? PALETTE.neonYellow : PALETTE.neonPink;
        } else {
          const weave = ((x + y) & 1) === 0;
          color = weave ? PALETTE.aptRugB : PALETTE.aptRugA;
          if (n > 0.92) color = shade(PALETTE.neonPink, 0.78);
        }
      } else if (kind === 'floor_street') {
        // Dark wet Night City asphalt with clean specular puddle streaks (no noisy polka-dots)
        const wetBand = Math.abs(y - 14 + Math.sin(x * 0.14) * 2.5) < 3.2;
        if (edge < 0.03) {
          color = shade(PALETTE.asphaltA, 0.8);
        } else if (wetBand) {
          const streak = (x + y * 2) % 13 === 0 ? PALETTE.neonCyan : (x + y) % 17 === 0 ? PALETTE.neonPink : PALETTE.asphaltWet;
          color = n > 0.75 ? shade(streak, 0.55) : shade(PALETTE.asphaltWet, 0.95);
        } else {
          color = bayer(x, y, 0.28) ? PALETTE.asphaltB : PALETTE.asphaltA;
          if (n > 0.96) color = shade(PALETTE.asphaltB, 1.18);
          if (n < 0.05) color = shade(PALETTE.asphaltA, 0.82);
        }
      } else if (kind === 'floor_crosswalk') {
        // Clean diagonal-aligned crosswalk bar inside the diamond
        const bar = Math.abs(u) < 0.55 && Math.abs(v) < 0.85 && Math.floor((v + 1) * 3) % 2 === 0;
        color = bar ? (n < 0.1 ? shade(PALETTE.crosswalk, 0.78) : PALETTE.crosswalk) : PALETTE.asphaltA;
      } else if (kind === 'floor_sidewalk') {
        const curb = edge < 0.09;
        const seam = Math.abs(u % 1) < 0.04 || Math.abs(v % 1) < 0.04;
        if (edge < 0.04) {
          color = shade(PALETTE.sidewalkA, 0.65);
        } else if (curb) {
          color = y > TILE_H / 2 ? shade(PALETTE.sidewalkA, 0.75) : shade(PALETTE.sidewalkB, 1.14);
        } else if (seam) {
          color = shade(PALETTE.sidewalkA, 0.72);
        } else {
          const base = bayer(x, y, 0.42) ? PALETTE.sidewalkB : PALETTE.sidewalkA;
          color = n > 0.93 ? shade(base, 1.1) : n < 0.07 ? shade(base, 0.9) : base;
        }
      }

      ctx.fillStyle = color;
      ctx.fillRect(x, y, 1, 1);
    }
  }

  return toNearestTexture(canvas);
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
    case 'wall_apt': {
      // Thin architectural cutaway wall (NOT a thick clunky cube!)
      drawIsoPrism(ctx, cx, baseY, -16, 16, -16, -8, 0, 50, PALETTE.aptWallTop, PALETTE.aptWallBase, PALETTE.shadow);
      // Baseboard trim & neon accent line along the inner (+Y) face
      drawIsoDecalLeft(ctx, cx, baseY, -16, 16, -8, 0, 4, PALETTE.metalDark);
      drawIsoDecalLeft(ctx, cx, baseY, -16, 16, -8, 4, 6, PALETTE.aptWallTrim, 0.22);
      // Subtle recessed wall panel
      drawIsoDecalLeft(ctx, cx, baseY, -12, 12, -8, 12, 42, shade(PALETTE.aptWallBase, 0.88));
      break;
    }

    case 'wall_window': {
      drawIsoPrism(ctx, cx, baseY, -16, 16, -16, -8, 0, 50, PALETTE.aptWallTop, PALETTE.aptWallBase, PALETTE.shadow);
      drawIsoDecalLeft(ctx, cx, baseY, -16, 16, -8, 0, 4, PALETTE.metalDark);
      drawIsoDecalLeft(ctx, cx, baseY, -16, 16, -8, 4, 6, PALETTE.aptWallTrim, 0.22);
      // True perspective skyline window inset on the inner wall face
      drawIsoDecalLeft(ctx, cx, baseY, -12, 12, -8, 12, 42, PALETTE.ink);
      drawIsoDecalLeft(ctx, cx, baseY, -11, 11, -8, 13, 41, '#10183a');
      // Distant megabuilding silhouettes following the skewed window
      drawIsoDecalLeft(ctx, cx, baseY, -10, -4, -8, 13, 28, '#080b18');
      drawIsoDecalLeft(ctx, cx, baseY, -3, 3, -8, 13, 34, '#090d1f');
      drawIsoDecalLeft(ctx, cx, baseY, 4, 10, -8, 13, 24, '#080b18');
      // Glowing skyline lights
      drawIsoDecalLeft(ctx, cx, baseY, -8, -6, -8, 22, 24, PALETTE.neonCyan, 0.35);
      drawIsoDecalLeft(ctx, cx, baseY, -1, 1, -8, 28, 30, PALETTE.neonPink, 0.35);
      drawIsoDecalLeft(ctx, cx, baseY, 6, 8, -8, 19, 21, PALETTE.neonYellow, 0.35);
      // Window mullion divider
      drawIsoDecalLeft(ctx, cx, baseY, -0.5, 0.5, -8, 13, 41, PALETTE.metalDark);
      break;
    }

    case 'wall_street': {
      // Tall gritty Night City street facade with perspective shutter & neon sign
      drawIsoPrism(ctx, cx, baseY, -16, 16, -16, -6, 0, 56, PALETTE.metalMid, PALETTE.metalDark, PALETTE.ink);
      // Recessed roll-up shutter
      drawIsoDecalLeft(ctx, cx, baseY, -12, 12, -6, 0, 26, '#141925');
      for (let z = 3; z < 25; z += 4) {
        drawIsoDecalLeft(ctx, cx, baseY, -12, 12, -6, z, z + 1, '#263046');
      }
      // Overhead perspective neon awning band
      drawIsoDecalLeft(ctx, cx, baseY, -14, 14, -6, 28, 31, PALETTE.neonPink, 0.3);
      // Upper glowing signage bar
      drawIsoDecalLeft(ctx, cx, baseY, -10, 10, -6, 38, 43, PALETTE.neonCyan, 0.28);
      drawIsoDecalLeft(ctx, cx, baseY, -8, 6, -6, 46, 48, PALETTE.neonYellow, 0.22);
      break;
    }

    case 'bed': {
      // Contact shadow
      fillPoly(ctx, [isoProj(cx, baseY, -14, -14, 0), isoProj(cx, baseY, 15, -14, 0), isoProj(cx, baseY, 15, 15, 0), isoProj(cx, baseY, -14, 15, 0)], 'rgba(0,0,0,0.4)');
      // Bed frame & headboard
      drawIsoPrism(ctx, cx, baseY, -13, 13, -14, 14, 0, 5, PALETTE.bedFrame, PALETTE.metalDark, PALETTE.ink);
      drawIsoPrism(ctx, cx, baseY, -13, 13, -14, -10, 5, 18, PALETTE.metalMid, PALETTE.metalDark, PALETTE.ink);
      drawIsoDecalLeft(ctx, cx, baseY, -10, 10, -10, 13, 15, PALETTE.neonYellow, 0.35);
      // Mattress
      drawIsoPrism(ctx, cx, baseY, -12, 12, -10, 13, 5, 10, PALETTE.bedPillow, '#94a3b8', '#64748b');
      // Duvet / crimson blanket pulled halfway
      drawIsoPrism(ctx, cx, baseY, -12, 12, -2, 13, 5, 12, PALETTE.bedSheet, shade(PALETTE.bedSheet, 0.8), shade(PALETTE.bedSheet, 0.6));
      // Pillows
      drawIsoPrism(ctx, cx, baseY, -10, -1, -9, -3, 10, 13, '#e2e8f0', '#cbd5e1', '#94a3b8');
      drawIsoPrism(ctx, cx, baseY, 1, 10, -9, -3, 10, 13, '#e2e8f0', '#cbd5e1', '#94a3b8');
      break;
    }

    case 'terminal': {
      // Desk legs + tabletop
      drawIsoPrism(ctx, cx, baseY, -13, -9, -10, 10, 0, 14, PALETTE.metalDark, PALETTE.ink, PALETTE.ink);
      drawIsoPrism(ctx, cx, baseY, 9, 13, -10, 10, 0, 14, PALETTE.metalDark, PALETTE.ink, PALETTE.ink);
      drawIsoPrism(ctx, cx, baseY, -14, 14, -11, 11, 13, 16, PALETTE.metalMid, PALETTE.metalDark, PALETTE.ink);
      // Glowing cyan cyberdeck monitor angled in perspective
      drawIsoPrism(ctx, cx, baseY, -2, 2, -6, -2, 16, 20, PALETTE.metalDark, PALETTE.ink, PALETTE.ink);
      drawIsoPrism(ctx, cx, baseY, -11, 11, -8, -4, 20, 34, PALETTE.metalLight, PALETTE.metalMid, PALETTE.metalDark);
      drawIsoDecalLeft(ctx, cx, baseY, -9, 9, -4, 22, 32, PALETTE.ink);
      drawIsoDecalLeft(ctx, cx, baseY, -8, 8, -4, 23, 31, '#052b36');
      drawIsoDecalLeft(ctx, cx, baseY, -7, 3, -4, 28, 29, PALETTE.neonCyan, 0.3);
      drawIsoDecalLeft(ctx, cx, baseY, -7, 6, -4, 25, 26, PALETTE.neonGreen, 0.25);
      // Glowing keyboard pad on desk
      drawIsoDecalLeft(ctx, cx, baseY, -6, 6, 4, 16, 17, PALETTE.neonPink, 0.3);
      break;
    }

    case 'fridge': {
      drawIsoPrism(ctx, cx, baseY, -10, 10, -9, 9, 0, 36, PALETTE.metalLight, PALETTE.metalMid, PALETTE.metalDark);
      // Upper freezer seam + handle + coolant neon strip
      drawIsoDecalLeft(ctx, cx, baseY, -10, 10, 9, 23, 24, PALETTE.ink);
      drawIsoDecalLeft(ctx, cx, baseY, -7, -5, 9, 6, 32, PALETTE.neonCyan, 0.35);
      drawIsoDecalLeft(ctx, cx, baseY, 5, 7, 9, 28, 30, PALETTE.neonAmber, 0.3);
      break;
    }

    case 'door_to_street':
    case 'door_to_apt': {
      const glow = kind === 'door_to_street' ? PALETTE.neonYellow : PALETTE.neonCyan;
      // Sleek recessed doorframe (NOT a chunky floating box!)
      drawIsoPrism(ctx, cx, baseY, -14, 14, -4, 4, 0, 44, PALETTE.metalMid, PALETTE.metalDark, PALETTE.ink);
      // Dark open doorway recess
      drawIsoDecalLeft(ctx, cx, baseY, -9, 9, 4, 0, 37, '#060914');
      // Perspective glowing frame trim
      drawIsoDecalLeft(ctx, cx, baseY, -11, -9, 4, 0, 39, glow, 0.4);
      drawIsoDecalLeft(ctx, cx, baseY, 9, 11, 4, 0, 39, glow, 0.4);
      drawIsoDecalLeft(ctx, cx, baseY, -11, 11, 4, 37, 39, glow, 0.4);
      // Keypad
      drawIsoDecalLeft(ctx, cx, baseY, 11, 13, 4, 18, 22, PALETTE.neonGreen, 0.35);
      break;
    }

    case 'ramen_stall': {
      // Base wooden counter
      drawIsoPrism(ctx, cx, baseY, -15, 15, -10, 10, 0, 16, PALETTE.woodWarm, shade(PALETTE.woodWarm, 0.78), shade(PALETTE.woodWarm, 0.55));
      // Counter front neon strip
      drawIsoDecalLeft(ctx, cx, baseY, -14, 14, 10, 11, 13, PALETTE.neonAmber, 0.3);
      // Corner support poles
      drawIsoPrism(ctx, cx, baseY, -14, -12, -9, -7, 16, 38, PALETTE.metalMid, PALETTE.metalDark, PALETTE.ink);
      drawIsoPrism(ctx, cx, baseY, 12, 14, -9, -7, 16, 38, PALETTE.metalMid, PALETTE.metalDark, PALETTE.ink);
      // Neon-lit awning canopy
      drawIsoPrism(ctx, cx, baseY, -16, 16, -11, 12, 36, 42, PALETTE.neonPink, shade(PALETTE.neonPink, 0.7), PALETTE.aptRugA);
      // Glowing paper lanterns hanging under canopy
      drawIsoDecalLeft(ctx, cx, baseY, -10, -7, 12, 29, 35, PALETTE.neonAmber, 0.4);
      drawIsoDecalLeft(ctx, cx, baseY, 7, 10, 12, 29, 35, PALETTE.neonAmber, 0.4);
      // Steaming ramen bowls on counter
      drawIsoPrism(ctx, cx, baseY, -4, 4, 2, 8, 16, 19, PALETTE.crosswalk, '#94a3b8', '#64748b');
      drawIsoDecalLeft(ctx, cx, baseY, -2, 2, 8, 18, 19, PALETTE.neonYellow, 0.25);
      // Two tiny stools out front
      drawIsoPrism(ctx, cx, baseY, -10, -6, 12, 15, 0, 7, PALETTE.metalLight, PALETTE.metalDark, PALETTE.ink);
      drawIsoPrism(ctx, cx, baseY, 6, 10, 12, 15, 0, 7, PALETTE.metalLight, PALETTE.metalDark, PALETTE.ink);
      break;
    }

    case 'vending': {
      drawIsoPrism(ctx, cx, baseY, -11, 11, -9, 9, 0, 38, PALETTE.metalLight, PALETTE.metalMid, PALETTE.metalDark);
      // Perspective product display window
      drawIsoDecalLeft(ctx, cx, baseY, -8, 8, 9, 14, 33, PALETTE.ink);
      drawIsoDecalLeft(ctx, cx, baseY, -7, 7, 9, 15, 32, '#072235', 0.25);
      // Rows of glowing drink cans
      const cols = [PALETTE.neonPink, PALETTE.neonYellow, PALETTE.neonCyan, PALETTE.neonGreen];
      for (let row = 0; row < 3; row++) {
        for (let col = 0; col < 3; col++) {
          drawIsoDecalLeft(
            ctx,
            cx,
            baseY,
            -6 + col * 4.5,
            -3 + col * 4.5,
            9,
            17 + row * 5,
            20 + row * 5,
            cols[(row + col) % cols.length],
            0.2
          );
        }
      }
      // Dispense slot
      drawIsoDecalLeft(ctx, cx, baseY, -7, 7, 9, 4, 9, PALETTE.ink);
      break;
    }

    case 'streetlamp': {
      drawIsoPrism(ctx, cx, baseY, -4, 4, -4, 4, 0, 5, PALETTE.metalMid, PALETTE.metalDark, PALETTE.ink);
      ctx.fillStyle = PALETTE.metalDark;
      ctx.fillRect(cx - 2, baseY - 72, 4, 58);
      ctx.fillStyle = PALETTE.metalLight;
      ctx.fillRect(cx - 1, baseY - 72, 1, 58);
      ctx.fillStyle = PALETTE.metalMid;
      ctx.fillRect(cx - 2, baseY - 72, 16, 3);
      // Soft glowing lamp head + light cone
      ctx.fillStyle = 'rgba(252, 238, 10, 0.28)';
      ctx.fillRect(cx + 6, baseY - 71, 10, 7);
      ctx.fillStyle = PALETTE.neonYellow;
      ctx.fillRect(cx + 8, baseY - 69, 6, 3);
      ctx.fillStyle = 'rgba(252, 238, 10, 0.08)';
      fillPoly(ctx, [[cx + 8, baseY - 66], [cx + 14, baseY - 66], [cx + 28, baseY - 12], [cx - 6, baseY - 12]], 'rgba(252,238,10,0.08)');
      break;
    }

    case 'holo_sign': {
      drawIsoPrism(ctx, cx, baseY, -5, 5, -5, 5, 0, 6, PALETTE.metalDark, PALETTE.ink, PALETTE.ink);
      ctx.fillStyle = PALETTE.metalMid;
      ctx.fillRect(cx - 2, baseY - 46, 4, 34);
      // Floating glowing hologram billboard
      ctx.fillStyle = 'rgba(255, 0, 127, 0.22)';
      ctx.fillRect(cx - 20, baseY - 72, 40, 26);
      ctx.fillStyle = PALETTE.neonPink;
      ctx.fillRect(cx - 18, baseY - 70, 36, 22);
      for (let sy = 0; sy < 22; sy += 2) {
        ctx.fillStyle = 'rgba(7, 8, 15, 0.36)';
        ctx.fillRect(cx - 18, baseY - 70 + sy, 36, 1);
      }
      ctx.fillStyle = PALETTE.neonCyan;
      ctx.fillRect(cx - 14, baseY - 64, 28, 3);
      ctx.fillRect(cx - 10, baseY - 56, 20, 3);
      break;
    }
  }

  return toNearestTexture(canvas);
}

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
        ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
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
  ctx.fillStyle = shade(PALETTE.pants, 1.35);
  ctx.fillRect(cx - 5, 27, 2, 8);
  ctx.fillRect(cx + 2, 27, 2, 8);

  // High-collar Cyberpunk yellow jacket
  ctx.fillStyle = PALETTE.ink;
  ctx.fillRect(cx - 9, 13, 18, 15);
  ctx.fillStyle = PALETTE.jacket;
  ctx.fillRect(cx - 8, 14, 16, 13);
  ctx.fillStyle = PALETTE.jacketShade;
  ctx.fillRect(cx - 8, 22, 16, 5);
  ctx.fillRect(cx - 8, 16, 2, 9);
  ctx.fillRect(cx + 6, 16, 2, 9);
  ctx.fillStyle = PALETTE.neonCyan;
  ctx.fillRect(cx - 4, 14, 8, 2);
  ctx.fillRect(cx - 2, 17, 4, 8);
  ctx.fillStyle = PALETTE.ink;
  ctx.fillRect(cx - 1, 17, 2, 8);
  ctx.fillStyle = '#ffffa8';
  ctx.fillRect(cx - 8, 14, 16, 1);

  // Head & skin shading
  ctx.fillStyle = PALETTE.ink;
  ctx.fillRect(cx - 6, 5, 12, 10);
  ctx.fillStyle = PALETTE.skin;
  ctx.fillRect(cx - 5, 6, 10, 8);
  ctx.fillStyle = shade(PALETTE.skin, 0.85);
  ctx.fillRect(cx + 2, 6, 3, 8);

  // Layered neon cyan hair
  ctx.fillStyle = PALETTE.hair;
  ctx.fillRect(cx - 6, 3, 12, 5);
  ctx.fillRect(cx - 6, 7, 3, 5);
  ctx.fillStyle = '#a0fbff';
  ctx.fillRect(cx - 5, 3, 6, 2);

  // Glowing cyber-visor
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
