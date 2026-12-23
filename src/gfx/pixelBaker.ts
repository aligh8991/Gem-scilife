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

function drawDiamond(
  ctx: CanvasRenderingContext2D,
  cx: number,
  topY: number,
  w: number,
  h: number,
  fill: string,
  stroke?: string
): void {
  ctx.beginPath();
  ctx.moveTo(cx, topY);
  ctx.lineTo(cx + w / 2, topY + h / 2);
  ctx.lineTo(cx, topY + h);
  ctx.lineTo(cx - w / 2, topY + h / 2);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 1;
    ctx.stroke();
  }
}

function drawIsoBox(
  ctx: CanvasRenderingContext2D,
  cx: number,
  baseY: number,
  w: number,
  h: number,
  heightPx: number,
  topColor: string,
  leftColor: string,
  rightColor: string
): void {
  const topY = baseY - h - heightPx;
  const hw = w / 2;
  const hh = h / 2;

  // Left face
  ctx.beginPath();
  ctx.moveTo(cx - hw, topY + hh);
  ctx.lineTo(cx, topY + h);
  ctx.lineTo(cx, baseY);
  ctx.lineTo(cx - hw, baseY - hh);
  ctx.closePath();
  ctx.fillStyle = leftColor;
  ctx.fill();

  // Right face
  ctx.beginPath();
  ctx.moveTo(cx + hw, topY + hh);
  ctx.lineTo(cx, topY + h);
  ctx.lineTo(cx, baseY);
  ctx.lineTo(cx + hw, baseY - hh);
  ctx.closePath();
  ctx.fillStyle = rightColor;
  ctx.fill();

  // Top face
  drawDiamond(ctx, cx, topY, w, h, topColor, PALETTE.ink);
}

export interface BakedAssets {
  tiles: Record<TileKind, Texture>;
  props: Record<PropKind, Texture>;
  playerFrames: Texture[];
}

function bakeTile(kind: TileKind): Texture {
  const [canvas, ctx] = createCanvas(TILE_W, TILE_H);
  const cx = TILE_W / 2;

  switch (kind) {
    case 'floor_apt':
      drawDiamond(ctx, cx, 0, TILE_W, TILE_H, PALETTE.aptFloorA, PALETTE.ink);
      ctx.fillStyle = PALETTE.aptFloorHi;
      ctx.fillRect(cx - 10, 12, 2, 2);
      ctx.fillRect(cx + 8, 18, 2, 2);
      ctx.fillStyle = PALETTE.aptFloorB;
      ctx.fillRect(cx - 4, 15, 8, 2);
      break;
    case 'floor_apt_rug':
      drawDiamond(ctx, cx, 0, TILE_W, TILE_H, PALETTE.aptRugA, PALETTE.ink);
      drawDiamond(ctx, cx, 4, TILE_W - 16, TILE_H - 8, PALETTE.aptRugB);
      ctx.fillStyle = PALETTE.neonYellow;
      ctx.fillRect(cx - 2, 15, 4, 2);
      break;
    case 'floor_street':
      drawDiamond(ctx, cx, 0, TILE_W, TILE_H, PALETTE.asphaltA, PALETTE.ink);
      ctx.fillStyle = PALETTE.asphaltWet;
      ctx.fillRect(cx - 12, 14, 10, 2);
      ctx.fillRect(cx + 2, 20, 8, 2);
      break;
    case 'floor_crosswalk':
      drawDiamond(ctx, cx, 0, TILE_W, TILE_H, PALETTE.asphaltB, PALETTE.ink);
      ctx.fillStyle = PALETTE.crosswalk;
      ctx.fillRect(cx - 14, 12, 28, 3);
      ctx.fillRect(cx - 10, 18, 20, 3);
      break;
    case 'floor_sidewalk':
      drawDiamond(ctx, cx, 0, TILE_W, TILE_H, PALETTE.sidewalkA, PALETTE.ink);
      drawDiamond(ctx, cx, 2, TILE_W - 8, TILE_H - 4, PALETTE.sidewalkB);
      break;
    case 'void':
    default:
      break;
  }

  return toNearestTexture(canvas);
}

function bakeProp(kind: PropKind): Texture {
  const w = 64;
  const h = 96;
  const cx = w / 2;
  const baseY = h - 4;
  const [canvas, ctx] = createCanvas(w, h);

  switch (kind) {
    case 'wall_apt':
      drawIsoBox(ctx, cx, baseY, 64, 32, 48, PALETTE.aptWallTop, PALETTE.aptWallBase, PALETTE.shadow);
      ctx.fillStyle = PALETTE.aptWallTrim;
      ctx.fillRect(cx - 28, baseY - 22, 24, 2);
      break;
    case 'wall_window':
      drawIsoBox(ctx, cx, baseY, 64, 32, 48, PALETTE.aptWallTop, PALETTE.aptWallBase, PALETTE.shadow);
      ctx.fillStyle = PALETTE.neonCyan;
      ctx.fillRect(cx - 22, baseY - 46, 18, 22);
      ctx.fillStyle = PALETTE.neonPink;
      ctx.fillRect(cx - 18, baseY - 38, 10, 10);
      ctx.fillStyle = PALETTE.ink;
      ctx.fillRect(cx - 14, baseY - 46, 2, 22);
      break;
    case 'wall_street':
      drawIsoBox(ctx, cx, baseY, 64, 32, 56, PALETTE.metalMid, PALETTE.metalDark, PALETTE.ink);
      ctx.fillStyle = PALETTE.neonPink;
      ctx.fillRect(cx - 20, baseY - 44, 16, 4);
      ctx.fillStyle = PALETTE.neonCyan;
      ctx.fillRect(cx + 6, baseY - 36, 14, 4);
      break;
    case 'bed':
      drawIsoBox(ctx, cx, baseY, 54, 27, 14, PALETTE.bedSheet, PALETTE.bedFrame, PALETTE.ink);
      drawIsoBox(ctx, cx - 10, baseY - 12, 22, 11, 6, PALETTE.bedPillow, PALETTE.metalLight, PALETTE.metalMid);
      ctx.fillStyle = PALETTE.neonYellow;
      ctx.fillRect(cx + 6, baseY - 20, 8, 2);
      break;
    case 'terminal':
      drawIsoBox(ctx, cx, baseY, 44, 22, 18, PALETTE.metalMid, PALETTE.metalDark, PALETTE.ink);
      drawIsoBox(ctx, cx, baseY - 18, 28, 14, 18, PALETTE.metalLight, PALETTE.metalDark, PALETTE.ink);
      ctx.fillStyle = PALETTE.neonCyan;
      ctx.fillRect(cx - 10, baseY - 36, 12, 10);
      ctx.fillStyle = PALETTE.neonGreen;
      ctx.fillRect(cx - 8, baseY - 34, 8, 2);
      ctx.fillRect(cx - 8, baseY - 30, 5, 2);
      break;
    case 'fridge':
      drawIsoBox(ctx, cx, baseY, 36, 18, 40, PALETTE.metalLight, PALETTE.metalMid, PALETTE.metalDark);
      ctx.fillStyle = PALETTE.neonCyan;
      ctx.fillRect(cx - 10, baseY - 42, 4, 18);
      break;
    case 'door_to_street':
    case 'door_to_apt': {
      const glow = kind === 'door_to_street' ? PALETTE.neonYellow : PALETTE.neonCyan;
      drawIsoBox(ctx, cx, baseY, 46, 23, 44, PALETTE.metalMid, PALETTE.metalDark, PALETTE.ink);
      ctx.fillStyle = glow;
      ctx.fillRect(cx - 14, baseY - 52, 2, 34);
      ctx.fillRect(cx + 12, baseY - 52, 2, 34);
      ctx.fillRect(cx - 14, baseY - 52, 28, 2);
      break;
    }
    case 'ramen_stall':
      drawIsoBox(ctx, cx, baseY, 58, 29, 20, PALETTE.woodWarm, PALETTE.metalDark, PALETTE.ink);
      // Canopy
      drawIsoBox(ctx, cx, baseY - 34, 60, 30, 10, PALETTE.neonPink, PALETTE.aptRugA, PALETTE.ink);
      // Lanterns
      ctx.fillStyle = PALETTE.neonAmber;
      ctx.fillRect(cx - 18, baseY - 36, 6, 8);
      ctx.fillRect(cx + 12, baseY - 36, 6, 8);
      // Counter bowl
      ctx.fillStyle = PALETTE.neonYellow;
      ctx.fillRect(cx - 4, baseY - 26, 8, 4);
      break;
    case 'vending':
      drawIsoBox(ctx, cx, baseY, 40, 20, 42, PALETTE.metalLight, PALETTE.metalDark, PALETTE.ink);
      ctx.fillStyle = PALETTE.neonCyan;
      ctx.fillRect(cx - 12, baseY - 46, 12, 22);
      ctx.fillStyle = PALETTE.neonPink;
      ctx.fillRect(cx - 10, baseY - 42, 8, 4);
      ctx.fillStyle = PALETTE.neonYellow;
      ctx.fillRect(cx - 10, baseY - 34, 8, 4);
      break;
    case 'streetlamp':
      ctx.fillStyle = PALETTE.metalMid;
      ctx.fillRect(cx - 2, baseY - 68, 4, 58);
      ctx.fillStyle = PALETTE.metalLight;
      ctx.fillRect(cx - 2, baseY - 68, 16, 4);
      ctx.fillStyle = PALETTE.neonYellow;
      ctx.fillRect(cx + 8, baseY - 64, 6, 4);
      break;
    case 'holo_sign':
      ctx.fillStyle = PALETTE.metalDark;
      ctx.fillRect(cx - 2, baseY - 48, 4, 38);
      ctx.fillStyle = PALETTE.neonPink;
      ctx.globalAlpha = 0.85;
      ctx.fillRect(cx - 18, baseY - 68, 36, 22);
      ctx.globalAlpha = 1;
      ctx.fillStyle = PALETTE.neonCyan;
      ctx.fillRect(cx - 14, baseY - 62, 28, 4);
      ctx.fillRect(cx - 10, baseY - 54, 20, 4);
      break;
  }

  return toNearestTexture(canvas);
}

function bakePlayerFrame(stepOffset: number): Texture {
  const w = 32;
  const h = 48;
  const [canvas, ctx] = createCanvas(w, h);
  const cx = 16;

  // Shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
  ctx.fillRect(cx - 8, 40, 16, 5);

  // Boots
  ctx.fillStyle = PALETTE.boots;
  ctx.fillRect(cx - 6, 36 + stepOffset, 4, 5);
  ctx.fillRect(cx + 2, 36 - stepOffset, 4, 5);

  // Pants
  ctx.fillStyle = PALETTE.pants;
  ctx.fillRect(cx - 6, 26, 5, 11);
  ctx.fillRect(cx + 1, 26, 5, 11);

  // Cyberpunk Yellow Jacket
  ctx.fillStyle = PALETTE.jacket;
  ctx.fillRect(cx - 8, 14, 16, 13);
  ctx.fillStyle = PALETTE.jacketShade;
  ctx.fillRect(cx - 8, 22, 16, 5);
  ctx.fillStyle = PALETTE.neonCyan;
  ctx.fillRect(cx - 3, 16, 6, 8);

  // Head
  ctx.fillStyle = PALETTE.skin;
  ctx.fillRect(cx - 5, 6, 10, 8);

  // Neon Cyan Hair
  ctx.fillStyle = PALETTE.hair;
  ctx.fillRect(cx - 6, 3, 12, 5);
  ctx.fillRect(cx - 6, 7, 3, 4);

  // Visor / Eyes
  ctx.fillStyle = PALETTE.neonPink;
  ctx.fillRect(cx - 4, 10, 8, 2);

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
