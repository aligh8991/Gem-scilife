import { Rectangle, Texture } from 'pixi.js';
import type { ApartmentTheme } from '../config/customization';
import { TILE_SIZE } from '../config/constants';
import { PALETTE } from '../config/palette';
import type { CarKind, CharacterCustomization, DecalKind, PropKind, TileKind } from '../types';
import { bakePlayerSpriteSet, type FacingDir } from './characterBaker';
import {
  bayerPick,
  bufferToTexture,
  createPixelBuffer,
  fillRectPx,
  mulberry32,
  putPx,
  rampHex,
  stampEllipseShadow,
  stampGlowHalo,
  type PixelBuffer
} from './pixelArtCore';

export type { FacingDir };

export interface AtlasFrameMeta {
  key: string;
  x: number;
  y: number;
  w: number;
  h: number;
  anchorX: number;
  anchorY: number;
  hasEmissive?: boolean;
}

export interface SpriteAtlasManifest {
  version: number;
  width: number;
  height: number;
  frames: Record<string, AtlasFrameMeta>;
}

export interface SpriteAtlasBundle {
  sheetTexture: Texture;
  emissiveSheetTexture: Texture | null;
  manifest: SpriteAtlasManifest;
  tiles: Record<TileKind, Texture>;
  props: Record<PropKind, Texture>;
  emissives: Partial<Record<PropKind, Texture>>;
  cars: Record<CarKind, { tex: Texture; emissive: Texture }>;
  decals: Record<DecalKind, Texture>;
  bakePlayerSprites: (config: CharacterCustomization) => Record<FacingDir, [Texture, Texture, Texture]>;
  getFrame: (key: string) => Texture | undefined;
  dispose: () => void;
}

interface StampEntry {
  key: string;
  buf: PixelBuffer;
  emissive?: PixelBuffer;
  anchorX: number;
  anchorY: number;
}

function bakeTileBuffer(
  kind: TileKind,
  overrides?: { floorColor?: string; rugColor?: string }
): PixelBuffer {
  const buf = createPixelBuffer(TILE_SIZE, TILE_SIZE);
  const rand = mulberry32(kind.length * 733 + kind.charCodeAt(0) * 97);
  if (kind === 'void') return buf;

  const floorBase = overrides?.floorColor ?? PALETTE.aptFloorA;
  const rugBase = overrides?.rugColor ?? PALETTE.aptRugA;

  for (let y = 0; y < TILE_SIZE; y++) {
    for (let x = 0; x < TILE_SIZE; x++) {
      const n = rand();
      let color: string = floorBase;

      if (kind === 'floor_apt') {
        const plankRow = Math.floor(y / 8);
        const plankSeamY = y % 8 === 0;
        const plankSeamX = (x + plankRow * 16) % 32 === 0;
        if (plankSeamY || plankSeamX) {
          color = rampHex(floorBase, -0.36);
        } else {
          const alt = plankRow % 2 === 0 ? 0.1 : -0.05;
          const grain = bayerPick(x, y, 0.28 + (n > 0.88 ? 0.22 : 0)) ? 0.12 : -0.07;
          color = rampHex(floorBase, alt + grain);
        }
      } else if (kind === 'floor_apt_rug') {
        const border = x === 0 || x === 31 || y === 0 || y === 31;
        const innerTrim = x === 2 || x === 29 || y === 2 || y === 29;
        if (border) color = rampHex(rugBase, -0.45);
        else if (innerTrim) color = (x + y) % 4 === 0 ? PALETTE.neonYellow : PALETTE.neonPink;
        else color = rampHex(rugBase, ((x + y) & 1) === 0 ? 0.16 : -0.09);
      } else if (kind === 'floor_lounge') {
        const grid = x % 16 === 0 || y % 16 === 0;
        const sheen = (x + y) % 16 === 1 ? 0.12 : 0;
        color = grid ? '#2b365c' : rampHex('#19223b', (bayerPick(x, y, 0.25) ? 0.08 : -0.05) + sheen);
      } else if (kind === 'floor_lab') {
        const circuit = x === 16 || y === 16;
        color = circuit ? '#195466' : rampHex('#121a2a', bayerPick(x, y, 0.22) ? 0.07 : -0.06);
        if (x === 16 && y % 6 === 0) color = PALETTE.neonCyan;
        if (y === 16 && x % 10 === 0) color = PALETTE.neonGreen;
      } else if (kind === 'floor_street') {
        const wetBand = Math.abs(y - 16 + Math.sin(x * 0.25) * 3) < 5;
        if (wetBand && n > 0.66) {
          const neon =
            (x + y * 3) % 17 === 0 ? PALETTE.neonCyan : (x + y) % 21 === 0 ? PALETTE.neonPink : PALETTE.asphaltWet;
          color = rampHex(neon, -0.14);
        } else {
          color = rampHex(bayerPick(x, y, 0.32) ? PALETTE.asphaltB : PALETTE.asphaltA, n > 0.93 ? 0.16 : -0.06);
        }
      } else if (kind === 'floor_crosswalk') {
        const stripe = y >= 5 && y <= 26 && Math.floor(x / 6) % 2 === 0;
        color = stripe
          ? rampHex(PALETTE.crosswalk, n < 0.16 ? -0.24 : 0.1)
          : rampHex(PALETTE.asphaltA, n > 0.9 ? 0.12 : -0.05);
      } else if (kind === 'floor_sidewalk') {
        const seam = x === 0 || y === 0 || (x === 16 && y % 2 === 0);
        const curbBottom = y >= 29;
        if (seam) color = rampHex(PALETTE.sidewalkA, -0.36);
        else if (curbBottom) color = rampHex(PALETTE.sidewalkA, -0.25);
        else color = rampHex(bayerPick(x, y, 0.4) ? PALETTE.sidewalkB : PALETTE.sidewalkA, n > 0.92 ? 0.15 : -0.05);
      }

      putPx(buf, x, y, color);
    }
  }
  return buf;
}

function bakePropBuffer(
  kind: PropKind,
  overrides?: { wallColor?: string; trimColor?: string }
): { buf: PixelBuffer; emissive?: PixelBuffer } {
  const w = 64;
  const h = 64;
  const cx = 32;
  const baseY = 58;
  const buf = createPixelBuffer(w, h);
  const eBuf = createPixelBuffer(w, h);
  let hasEmissive = false;

  const wallCol = overrides?.wallColor ?? PALETTE.aptWallBase;
  const trimCol = overrides?.trimColor ?? PALETTE.neonCyan;

  const addGlow = (x: number, y: number, gw: number, gh: number, color: string, alpha = 0.72) => {
    hasEmissive = true;
    stampGlowHalo(eBuf, x, y, gw, gh, color, alpha);
  };

  switch (kind) {
    case 'wall_apt_top': {
      fillRectPx(buf, cx - 16, baseY - 34, 32, 34, PALETTE.ink);
      fillRectPx(buf, cx - 16, baseY - 34, 32, 7, rampHex(wallCol, 0.3));
      fillRectPx(buf, cx - 16, baseY - 27, 32, 21, wallCol);
      fillRectPx(buf, cx - 16, baseY - 6, 32, 6, PALETTE.metalDark);
      fillRectPx(buf, cx - 16, baseY - 7, 32, 1, trimCol);
      addGlow(cx - 16, baseY - 7, 32, 2, trimCol, 0.38);
      break;
    }
    case 'wall_apt_left': {
      fillRectPx(buf, cx - 16, baseY - 34, 14, 34, PALETTE.ink);
      fillRectPx(buf, cx - 15, baseY - 33, 12, 6, rampHex(wallCol, 0.24));
      fillRectPx(buf, cx - 15, baseY - 27, 12, 27, rampHex(wallCol, -0.06));
      fillRectPx(buf, cx - 4, baseY - 33, 1, 33, trimCol);
      addGlow(cx - 4, baseY - 30, 2, 26, trimCol, 0.35);
      break;
    }
    case 'wall_apt_right': {
      fillRectPx(buf, cx + 2, baseY - 34, 14, 34, PALETTE.ink);
      fillRectPx(buf, cx + 3, baseY - 33, 12, 6, rampHex(wallCol, 0.14));
      fillRectPx(buf, cx + 3, baseY - 27, 12, 27, rampHex(wallCol, -0.22));
      fillRectPx(buf, cx + 3, baseY - 33, 1, 33, rampHex(trimCol, -0.15));
      addGlow(cx + 2, baseY - 30, 2, 26, trimCol, 0.3);
      break;
    }
    case 'wall_apt_corner_tl': {
      fillRectPx(buf, cx - 16, baseY - 34, 32, 34, PALETTE.ink);
      fillRectPx(buf, cx - 16, baseY - 34, 32, 7, rampHex(wallCol, 0.3));
      fillRectPx(buf, cx - 16, baseY - 27, 32, 27, rampHex(wallCol, -0.04));
      fillRectPx(buf, cx - 16, baseY - 7, 32, 1, trimCol);
      fillRectPx(buf, cx - 4, baseY - 33, 1, 33, trimCol);
      addGlow(cx - 12, baseY - 26, 20, 20, trimCol, 0.3);
      break;
    }
    case 'wall_apt_corner_tr': {
      fillRectPx(buf, cx - 16, baseY - 34, 32, 34, PALETTE.ink);
      fillRectPx(buf, cx - 16, baseY - 34, 32, 7, rampHex(wallCol, 0.22));
      fillRectPx(buf, cx - 16, baseY - 27, 32, 27, rampHex(wallCol, -0.18));
      fillRectPx(buf, cx - 16, baseY - 7, 32, 1, trimCol);
      fillRectPx(buf, cx + 3, baseY - 33, 1, 33, trimCol);
      addGlow(cx - 8, baseY - 26, 18, 20, trimCol, 0.28);
      break;
    }
    case 'wall_window': {
      fillRectPx(buf, cx - 16, baseY - 34, 32, 34, PALETTE.ink);
      fillRectPx(buf, cx - 16, baseY - 34, 32, 7, rampHex(wallCol, 0.28));
      fillRectPx(buf, cx - 16, baseY - 27, 32, 21, wallCol);
      fillRectPx(buf, cx - 16, baseY - 6, 32, 6, PALETTE.metalDark);
      fillRectPx(buf, cx - 16, baseY - 7, 32, 1, trimCol);
      fillRectPx(buf, cx - 12, baseY - 25, 24, 16, PALETTE.ink);
      fillRectPx(buf, cx - 11, baseY - 24, 22, 14, '#121d45');
      fillRectPx(buf, cx - 7, baseY - 16, 2, 2, PALETTE.neonCyan);
      fillRectPx(buf, cx + 1, baseY - 19, 2, 2, PALETTE.neonPink);
      fillRectPx(buf, cx + 7, baseY - 14, 2, 2, PALETTE.neonYellow);
      addGlow(cx - 10, baseY - 23, 20, 12, PALETTE.neonCyan, 0.42);
      break;
    }
    case 'wall_street': {
      fillRectPx(buf, cx - 16, baseY - 40, 32, 40, PALETTE.metalDark);
      fillRectPx(buf, cx - 16, baseY - 40, 32, 6, PALETTE.metalMid);
      fillRectPx(buf, cx - 14, baseY - 30, 28, 3, PALETTE.neonPink);
      addGlow(cx - 14, baseY - 30, 28, 3, PALETTE.neonPink, 0.65);
      break;
    }
    case 'bed': {
      stampEllipseShadow(buf, cx, baseY + 1, 15, 5, 0.48);
      fillRectPx(buf, cx - 13, baseY - 26, 26, 26, PALETTE.ink);
      fillRectPx(buf, cx - 12, baseY - 25, 24, 6, PALETTE.metalMid);
      fillRectPx(buf, cx - 10, baseY - 23, 20, 2, trimCol);
      addGlow(cx - 10, baseY - 23, 20, 2, trimCol, 0.6);
      fillRectPx(buf, cx - 12, baseY - 19, 24, 18, PALETTE.bedPillow);
      fillRectPx(buf, cx - 12, baseY - 12, 24, 11, PALETTE.bedSheet);
      fillRectPx(buf, cx - 12, baseY - 12, 24, 2, rampHex(PALETTE.bedSheet, 0.25));
      break;
    }
    case 'terminal': {
      stampEllipseShadow(buf, cx, baseY + 1, 14, 4, 0.42);
      fillRectPx(buf, cx - 14, baseY - 14, 28, 7, PALETTE.ink);
      fillRectPx(buf, cx - 10, baseY - 28, 20, 14, PALETTE.ink);
      fillRectPx(buf, cx - 9, baseY - 27, 18, 12, '#063340');
      fillRectPx(buf, cx - 7, baseY - 24, 10, 2, PALETTE.neonCyan);
      fillRectPx(buf, cx - 7, baseY - 20, 13, 2, PALETTE.neonGreen);
      addGlow(cx - 9, baseY - 27, 18, 12, PALETTE.neonCyan, 0.72);
      break;
    }
    case 'fridge': {
      stampEllipseShadow(buf, cx, baseY + 1, 11, 4, 0.45);
      fillRectPx(buf, cx - 10, baseY - 30, 20, 30, PALETTE.ink);
      fillRectPx(buf, cx - 9, baseY - 29, 18, 28, PALETTE.metalLight);
      fillRectPx(buf, cx - 7, baseY - 26, 2, 22, PALETTE.neonCyan);
      addGlow(cx - 7, baseY - 26, 2, 22, PALETTE.neonCyan, 0.6);
      break;
    }
    case 'holo_table': {
      stampEllipseShadow(buf, cx, baseY + 1, 14, 4, 0.42);
      fillRectPx(buf, cx - 12, baseY - 14, 24, 14, PALETTE.metalDark);
      fillRectPx(buf, cx - 8, baseY - 24, 16, 8, PALETTE.neonCyan);
      addGlow(cx - 10, baseY - 26, 20, 14, PALETTE.neonCyan, 0.72);
      break;
    }
    case 'cryo_pod': {
      stampEllipseShadow(buf, cx, baseY + 1, 12, 4, 0.48);
      fillRectPx(buf, cx - 10, baseY - 34, 20, 34, PALETTE.ink);
      fillRectPx(buf, cx - 9, baseY - 33, 18, 32, PALETTE.metalMid);
      fillRectPx(buf, cx - 4, baseY - 25, 8, 16, PALETTE.neonCyan);
      addGlow(cx - 6, baseY - 29, 12, 24, PALETTE.neonCyan, 0.78);
      break;
    }
    case 'couch': {
      stampEllipseShadow(buf, cx, baseY + 1, 15, 4, 0.45);
      fillRectPx(buf, cx - 14, baseY - 18, 28, 18, PALETTE.ink);
      fillRectPx(buf, cx - 13, baseY - 17, 26, 16, PALETTE.neonPurple);
      fillRectPx(buf, cx - 13, baseY - 3, 26, 2, trimCol);
      addGlow(cx - 12, baseY - 4, 24, 2, trimCol, 0.42);
      break;
    }
    case 'door_to_street':
    case 'door_to_apt':
    case 'door_to_lounge':
    case 'door_to_lab': {
      const glow =
        kind === 'door_to_street'
          ? PALETTE.neonYellow
          : kind === 'door_to_lounge'
          ? PALETTE.neonPink
          : kind === 'door_to_lab'
          ? PALETTE.neonGreen
          : PALETTE.neonCyan;
      fillRectPx(buf, cx - 14, baseY - 34, 28, 34, PALETTE.metalMid);
      fillRectPx(buf, cx - 10, baseY - 30, 20, 30, '#080c1a');
      fillRectPx(buf, cx - 12, baseY - 32, 24, 2, glow);
      addGlow(cx - 12, baseY - 32, 24, 32, glow, 0.62);
      break;
    }
    case 'ramen_stall': {
      stampEllipseShadow(buf, cx, baseY + 2, 22, 6, 0.48);
      fillRectPx(buf, cx - 20, baseY - 16, 40, 16, PALETTE.woodWarm);
      fillRectPx(buf, cx - 24, baseY - 41, 48, 8, PALETTE.neonPink);
      fillRectPx(buf, cx - 16, baseY - 31, 6, 7, PALETTE.neonAmber);
      fillRectPx(buf, cx + 10, baseY - 31, 6, 7, PALETTE.neonAmber);
      addGlow(cx - 16, baseY - 31, 6, 7, PALETTE.neonAmber, 0.85);
      addGlow(cx + 10, baseY - 31, 6, 7, PALETTE.neonAmber, 0.85);
      break;
    }
    case 'vending': {
      stampEllipseShadow(buf, cx, baseY + 1, 13, 4, 0.45);
      fillRectPx(buf, cx - 12, baseY - 34, 24, 34, PALETTE.metalMid);
      fillRectPx(buf, cx - 8, baseY - 29, 16, 18, '#07263b');
      addGlow(cx - 8, baseY - 29, 16, 18, PALETTE.neonCyan, 0.55);
      break;
    }
    case 'streetlamp': {
      stampEllipseShadow(buf, cx, baseY + 1, 7, 3, 0.42);
      fillRectPx(buf, cx - 2, baseY - 46, 4, 46, PALETTE.metalDark);
      fillRectPx(buf, cx + 8, baseY - 43, 5, 3, PALETTE.neonYellow);
      addGlow(cx + 5, baseY - 45, 11, 7, PALETTE.neonYellow, 0.9);
      break;
    }
    case 'holo_sign': {
      stampEllipseShadow(buf, cx, baseY + 1, 8, 3, 0.42);
      fillRectPx(buf, cx - 18, baseY - 50, 36, 20, PALETTE.neonPink);
      addGlow(cx - 19, baseY - 51, 38, 22, PALETTE.neonPink, 0.72);
      break;
    }
  }

  return { buf, emissive: hasEmissive ? eBuf : undefined };
}

function bakeCarBuffers(kind: CarKind): { buf: PixelBuffer; emissive: PixelBuffer } {
  const buf = createPixelBuffer(64, 36);
  const eBuf = createPixelBuffer(64, 36);
  const body =
    kind === 'car_taxi' ? PALETTE.neonYellow : kind === 'car_cyber' ? PALETTE.neonCyan : PALETTE.neonPurple;

  stampEllipseShadow(buf, 32, 30, 26, 5, 0.48);
  fillRectPx(buf, 6, 10, 52, 18, PALETTE.ink);
  fillRectPx(buf, 7, 11, 50, 16, body);
  fillRectPx(buf, 7, 22, 50, 5, rampHex(body, -0.35));
  fillRectPx(buf, 17, 12, 28, 7, '#101b36');
  fillRectPx(buf, 55, 16, 3, 5, '#ffffff');
  fillRectPx(buf, 6, 16, 3, 5, PALETTE.neonPink);

  stampGlowHalo(eBuf, 54, 15, 6, 7, '#fff6b8', 0.88);
  stampGlowHalo(eBuf, 4, 15, 6, 7, PALETTE.neonPink, 0.78);
  return { buf, emissive: eBuf };
}

function bakeDecalBuffer(kind: DecalKind): PixelBuffer {
  const buf = createPixelBuffer(48, 24);
  const cx = 24;
  const cy = 12;

  switch (kind) {
    case 'rug_shadow':
      fillRectPx(buf, 4, 4, 40, 16, 'rgba(16, 12, 32, 0.34)');
      break;
    case 'cable_strip':
      fillRectPx(buf, 2, 10, 44, 3, PALETTE.ink);
      fillRectPx(buf, 4, 11, 18, 1, PALETTE.neonCyan);
      fillRectPx(buf, 24, 11, 18, 1, PALETTE.neonPink);
      break;
    case 'neon_spill_cyan':
    case 'neon_spill_pink':
    case 'neon_spill_yellow':
    case 'puddle_ripple':
      stampEllipseShadow(buf, cx, cy, 17, 7, 0.24);
      break;
    case 'trash_bag':
      fillRectPx(buf, cx - 6, cy - 3, 12, 8, '#232a42');
      break;
    case 'flyer_scatter':
      fillRectPx(buf, cx - 8, cy - 2, 5, 3, PALETTE.neonYellow);
      fillRectPx(buf, cx + 2, cy + 1, 6, 3, PALETTE.neonCyan);
      break;
  }
  return buf;
}

function blitInto(dst: PixelBuffer, src: PixelBuffer, ox: number, oy: number): void {
  const sw = src.width;
  const sh = src.height;
  const dw = dst.width;
  const dh = dst.height;

  for (let y = 0; y < sh; y++) {
    const dy = oy + y;
    if (dy < 0 || dy >= dh) continue;
    for (let x = 0; x < sw; x++) {
      const dx = ox + x;
      if (dx < 0 || dx >= dw) continue;
      const sIdx = (y * sw + x) * 4;
      const sa = src.data[sIdx + 3];
      if (sa === 0) continue;

      const dIdx = (dy * dw + dx) * 4;
      const alpha = sa / 255;
      dst.data[dIdx] = Math.round(src.data[sIdx] * alpha + dst.data[dIdx] * (1 - alpha));
      dst.data[dIdx + 1] = Math.round(src.data[sIdx + 1] * alpha + dst.data[dIdx + 1] * (1 - alpha));
      dst.data[dIdx + 2] = Math.round(src.data[sIdx + 2] * alpha + dst.data[dIdx + 2] * (1 - alpha));
      dst.data[dIdx + 3] = Math.max(dst.data[dIdx + 3], sa);
    }
  }
}

export function buildSpriteAtlas(theme?: ApartmentTheme): SpriteAtlasBundle {
  const tileKinds: TileKind[] = [
    'floor_apt',
    'floor_apt_rug',
    'floor_lounge',
    'floor_lab',
    'floor_street',
    'floor_crosswalk',
    'floor_sidewalk',
    'void'
  ];
  const propKinds: PropKind[] = [
    'wall_apt_top',
    'wall_apt_left',
    'wall_apt_right',
    'wall_apt_corner_tl',
    'wall_apt_corner_tr',
    'wall_window',
    'wall_street',
    'bed',
    'terminal',
    'fridge',
    'holo_table',
    'cryo_pod',
    'couch',
    'door_to_street',
    'door_to_apt',
    'door_to_lounge',
    'door_to_lab',
    'ramen_stall',
    'vending',
    'streetlamp',
    'holo_sign'
  ];
  const carKinds: CarKind[] = ['car_taxi', 'car_cyber', 'car_van'];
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

  const entries: StampEntry[] = [];
  const padding = 2;

  for (const k of tileKinds) {
    entries.push({
      key: `tile:${k}`,
      buf: bakeTileBuffer(k, { floorColor: theme?.floorColor, rugColor: theme?.rugColor }),
      anchorX: 0,
      anchorY: 0
    });
  }

  for (const k of propKinds) {
    const baked = bakePropBuffer(k, { wallColor: theme?.wallColor, trimColor: theme?.trimColor });
    entries.push({
      key: `prop:${k}`,
      buf: baked.buf,
      emissive: baked.emissive,
      anchorX: 0.5,
      anchorY: 0.91
    });
  }

  for (const k of carKinds) {
    const baked = bakeCarBuffers(k);
    entries.push({
      key: `car:${k}`,
      buf: baked.buf,
      emissive: baked.emissive,
      anchorX: 0.5,
      anchorY: 0.65
    });
  }

  for (const k of decalKinds) {
    entries.push({
      key: `decal:${k}`,
      buf: bakeDecalBuffer(k),
      anchorX: 0.5,
      anchorY: 0.5
    });
  }

  const atlasWidth = 512;
  let penX = padding;
  let penY = padding;
  let shelfH = 0;

  const frames: Record<string, AtlasFrameMeta> = {};
  const placements: Array<{ entry: StampEntry; x: number; y: number }> = [];

  for (const entry of entries) {
    const ew = entry.buf.width;
    const eh = entry.buf.height;
    if (penX + ew + padding > atlasWidth) {
      penX = padding;
      penY += shelfH + padding;
      shelfH = 0;
    }
    placements.push({ entry, x: penX, y: penY });
    frames[entry.key] = {
      key: entry.key,
      x: penX,
      y: penY,
      w: ew,
      h: eh,
      anchorX: entry.anchorX,
      anchorY: entry.anchorY,
      hasEmissive: Boolean(entry.emissive)
    };
    penX += ew + padding;
    shelfH = Math.max(shelfH, eh);
  }

  const atlasHeight = Math.max(128, penY + shelfH + padding);
  const sheetBuf = createPixelBuffer(atlasWidth, atlasHeight);
  const emSheetBuf = createPixelBuffer(atlasWidth, atlasHeight);
  let anyEmissive = false;

  for (const { entry, x, y } of placements) {
    blitInto(sheetBuf, entry.buf, x, y);
    if (entry.emissive) {
      anyEmissive = true;
      blitInto(emSheetBuf, entry.emissive, x, y);
    }
  }

  const sheetTexture = bufferToTexture(sheetBuf);
  const emissiveSheetTexture = anyEmissive ? bufferToTexture(emSheetBuf) : null;

  const subTex = (source: Texture, key: string): Texture => {
    const meta = frames[key];
    return new Texture({
      source: source.source,
      frame: new Rectangle(meta.x, meta.y, meta.w, meta.h)
    });
  };

  const tiles = {} as Record<TileKind, Texture>;
  for (const k of tileKinds) tiles[k] = subTex(sheetTexture, `tile:${k}`);

  const props = {} as Record<PropKind, Texture>;
  const emissives: Partial<Record<PropKind, Texture>> = {};
  for (const k of propKinds) {
    props[k] = subTex(sheetTexture, `prop:${k}`);
    if (frames[`prop:${k}`].hasEmissive && emissiveSheetTexture) {
      emissives[k] = subTex(emissiveSheetTexture, `prop:${k}`);
    }
  }

  const cars = {} as Record<CarKind, { tex: Texture; emissive: Texture }>;
  for (const k of carKinds) {
    cars[k] = {
      tex: subTex(sheetTexture, `car:${k}`),
      emissive: emissiveSheetTexture
        ? subTex(emissiveSheetTexture, `car:${k}`)
        : subTex(sheetTexture, `car:${k}`)
    };
  }

  const decals = {} as Record<DecalKind, Texture>;
  for (const k of decalKinds) decals[k] = subTex(sheetTexture, `decal:${k}`);

  const frameMap = new Map<string, Texture>();
  for (const key of Object.keys(frames)) {
    frameMap.set(key, subTex(sheetTexture, key));
  }

  const dispose = () => {
    frameMap.forEach((t) => t.destroy(false));
    Object.values(tiles).forEach((t) => t.destroy(false));
    Object.values(props).forEach((t) => t.destroy(false));
    Object.values(emissives).forEach((t) => t?.destroy(false));
    Object.values(cars).forEach((c) => {
      c.tex.destroy(false);
      c.emissive.destroy(false);
    });
    Object.values(decals).forEach((t) => t.destroy(false));
    sheetTexture.destroy(true);
    emissiveSheetTexture?.destroy(true);
  };

  return {
    sheetTexture,
    emissiveSheetTexture,
    manifest: {
      version: 1,
      width: atlasWidth,
      height: atlasHeight,
      frames
    },
    tiles,
    props,
    emissives,
    cars,
    decals,
    bakePlayerSprites: bakePlayerSpriteSet,
    getFrame: (key: string) => frameMap.get(key),
    dispose
  };
}
