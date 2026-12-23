import { Texture } from 'pixi.js';
import { PALETTE, rampHex } from '../config/palette';
import type { CarKind, DecalKind, PropKind } from '../types';
import {
  bufferToTexture,
  createPixelBuffer,
  fillRectPx,
  stampEllipseShadow,
  stampGlowHalo
} from './pixelArtCore';

export function bakePropStamp(
  kind: PropKind,
  overrides?: { wallColor?: string; trimColor?: string }
): { tex: Texture; emissive?: Texture } {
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
      fillRectPx(buf, cx - 16, baseY - 34, 32, 7, rampHex(wallCol, 0.28));
      fillRectPx(buf, cx - 16, baseY - 27, 32, 21, wallCol);
      fillRectPx(buf, cx - 16, baseY - 6, 32, 6, PALETTE.metalDark);
      fillRectPx(buf, cx - 16, baseY - 7, 32, 1, trimCol);
      addGlow(cx - 16, baseY - 7, 32, 2, trimCol, 0.35);
      break;
    }

    case 'wall_apt_left': {
      fillRectPx(buf, cx - 16, baseY - 34, 14, 34, PALETTE.ink);
      fillRectPx(buf, cx - 15, baseY - 33, 12, 6, rampHex(wallCol, 0.22));
      fillRectPx(buf, cx - 15, baseY - 27, 12, 27, rampHex(wallCol, -0.06));
      fillRectPx(buf, cx - 4, baseY - 33, 1, 33, trimCol);
      addGlow(cx - 4, baseY - 30, 2, 26, trimCol, 0.32);
      break;
    }

    case 'wall_apt_right': {
      fillRectPx(buf, cx + 2, baseY - 34, 14, 34, PALETTE.ink);
      fillRectPx(buf, cx + 3, baseY - 33, 12, 6, rampHex(wallCol, 0.14));
      fillRectPx(buf, cx + 3, baseY - 27, 12, 27, rampHex(wallCol, -0.22));
      fillRectPx(buf, cx + 3, baseY - 33, 1, 33, rampHex(trimCol, -0.15));
      addGlow(cx + 2, baseY - 30, 2, 26, trimCol, 0.28);
      break;
    }

    case 'wall_apt_corner_tl': {
      fillRectPx(buf, cx - 16, baseY - 34, 32, 34, PALETTE.ink);
      fillRectPx(buf, cx - 16, baseY - 34, 32, 7, rampHex(wallCol, 0.28));
      fillRectPx(buf, cx - 16, baseY - 27, 32, 27, rampHex(wallCol, -0.04));
      fillRectPx(buf, cx - 16, baseY - 7, 32, 1, trimCol);
      fillRectPx(buf, cx - 4, baseY - 33, 1, 33, trimCol);
      addGlow(cx - 12, baseY - 26, 20, 20, trimCol, 0.28);
      break;
    }

    case 'wall_apt_corner_tr': {
      fillRectPx(buf, cx - 16, baseY - 34, 32, 34, PALETTE.ink);
      fillRectPx(buf, cx - 16, baseY - 34, 32, 7, rampHex(wallCol, 0.22));
      fillRectPx(buf, cx - 16, baseY - 27, 32, 27, rampHex(wallCol, -0.18));
      fillRectPx(buf, cx - 16, baseY - 7, 32, 1, trimCol);
      fillRectPx(buf, cx + 3, baseY - 33, 1, 33, trimCol);
      addGlow(cx - 8, baseY - 26, 18, 20, trimCol, 0.26);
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
      fillRectPx(buf, cx - 9, baseY - 19, 5, 9, '#090d1f');
      fillRectPx(buf, cx - 2, baseY - 22, 6, 12, '#0b1129');
      fillRectPx(buf, cx + 6, baseY - 17, 4, 7, '#090d1f');
      fillRectPx(buf, cx - 7, baseY - 16, 2, 2, PALETTE.neonCyan);
      fillRectPx(buf, cx + 1, baseY - 19, 2, 2, PALETTE.neonPink);
      fillRectPx(buf, cx + 7, baseY - 14, 2, 2, PALETTE.neonYellow);
      addGlow(cx - 10, baseY - 23, 20, 12, PALETTE.neonCyan, 0.35);
      break;
    }

    case 'wall_street': {
      fillRectPx(buf, cx - 16, baseY - 40, 32, 40, PALETTE.metalDark);
      fillRectPx(buf, cx - 16, baseY - 40, 32, 6, PALETTE.metalMid);
      for (let sy = 4; sy < 24; sy += 4) {
        fillRectPx(buf, cx - 13, baseY - sy, 26, 1, '#2d3752');
      }
      fillRectPx(buf, cx - 14, baseY - 30, 28, 3, PALETTE.neonPink);
      addGlow(cx - 14, baseY - 30, 28, 3, PALETTE.neonPink, 0.6);
      break;
    }

    case 'bed': {
      stampEllipseShadow(buf, cx, baseY + 1, 15, 5, 0.45);
      fillRectPx(buf, cx - 13, baseY - 26, 26, 26, PALETTE.ink);
      fillRectPx(buf, cx - 12, baseY - 25, 24, 6, PALETTE.metalMid);
      fillRectPx(buf, cx - 10, baseY - 23, 20, 2, trimCol);
      addGlow(cx - 10, baseY - 23, 20, 2, trimCol, 0.55);
      fillRectPx(buf, cx - 12, baseY - 19, 24, 18, PALETTE.bedPillow);
      fillRectPx(buf, cx - 10, baseY - 18, 9, 5, '#e8edf5');
      fillRectPx(buf, cx + 1, baseY - 18, 9, 5, '#e8edf5');
      fillRectPx(buf, cx - 12, baseY - 12, 24, 11, PALETTE.bedSheet);
      fillRectPx(buf, cx - 12, baseY - 12, 24, 2, rampHex(PALETTE.bedSheet, 0.25));
      fillRectPx(buf, cx - 12, baseY - 3, 24, 2, rampHex(PALETTE.bedSheet, -0.35));
      break;
    }

    case 'terminal': {
      stampEllipseShadow(buf, cx, baseY + 1, 14, 4, 0.4);
      fillRectPx(buf, cx - 12, baseY - 10, 3, 10, PALETTE.metalDark);
      fillRectPx(buf, cx + 9, baseY - 10, 3, 10, PALETTE.metalDark);
      fillRectPx(buf, cx - 14, baseY - 14, 28, 7, PALETTE.ink);
      fillRectPx(buf, cx - 13, baseY - 13, 26, 5, PALETTE.metalMid);
      fillRectPx(buf, cx - 7, baseY - 11, 14, 2, PALETTE.neonPink);
      fillRectPx(buf, cx - 10, baseY - 28, 20, 14, PALETTE.ink);
      fillRectPx(buf, cx - 9, baseY - 27, 18, 12, '#063340');
      fillRectPx(buf, cx - 7, baseY - 24, 10, 2, PALETTE.neonCyan);
      fillRectPx(buf, cx - 7, baseY - 20, 13, 2, PALETTE.neonGreen);
      addGlow(cx - 9, baseY - 27, 18, 12, PALETTE.neonCyan, 0.65);
      break;
    }

    case 'fridge': {
      stampEllipseShadow(buf, cx, baseY + 1, 11, 4, 0.42);
      fillRectPx(buf, cx - 10, baseY - 30, 20, 30, PALETTE.ink);
      fillRectPx(buf, cx - 9, baseY - 29, 18, 28, PALETTE.metalLight);
      fillRectPx(buf, cx - 9, baseY - 14, 18, 1, PALETTE.ink);
      fillRectPx(buf, cx - 7, baseY - 26, 2, 22, PALETTE.neonCyan);
      fillRectPx(buf, cx + 4, baseY - 24, 3, 2, PALETTE.neonAmber);
      addGlow(cx - 7, baseY - 26, 2, 22, PALETTE.neonCyan, 0.55);
      break;
    }

    case 'holo_table': {
      stampEllipseShadow(buf, cx, baseY + 1, 14, 4, 0.4);
      fillRectPx(buf, cx - 12, baseY - 14, 24, 14, PALETTE.metalDark);
      fillRectPx(buf, cx - 10, baseY - 12, 20, 4, trimCol);
      fillRectPx(buf, cx - 8, baseY - 24, 16, 8, PALETTE.neonCyan);
      addGlow(cx - 10, baseY - 26, 20, 14, PALETTE.neonCyan, 0.65);
      break;
    }

    case 'cryo_pod': {
      stampEllipseShadow(buf, cx, baseY + 1, 12, 4, 0.45);
      fillRectPx(buf, cx - 10, baseY - 34, 20, 34, PALETTE.ink);
      fillRectPx(buf, cx - 9, baseY - 33, 18, 32, PALETTE.metalMid);
      fillRectPx(buf, cx - 6, baseY - 28, 12, 22, '#0a3a52');
      fillRectPx(buf, cx - 4, baseY - 25, 8, 16, PALETTE.neonCyan);
      addGlow(cx - 6, baseY - 29, 12, 24, PALETTE.neonCyan, 0.72);
      break;
    }

    case 'couch': {
      stampEllipseShadow(buf, cx, baseY + 1, 15, 4, 0.42);
      fillRectPx(buf, cx - 14, baseY - 18, 28, 18, PALETTE.ink);
      fillRectPx(buf, cx - 13, baseY - 17, 26, 7, PALETTE.neonPurple);
      fillRectPx(buf, cx - 13, baseY - 10, 26, 9, rampHex(PALETTE.neonPurple, 0.2));
      fillRectPx(buf, cx - 13, baseY - 3, 26, 2, trimCol);
      addGlow(cx - 12, baseY - 4, 24, 2, trimCol, 0.35);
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
      fillRectPx(buf, cx - 12, baseY - 32, 2, 32, glow);
      fillRectPx(buf, cx + 10, baseY - 32, 2, 32, glow);
      fillRectPx(buf, cx - 12, baseY - 32, 24, 2, glow);
      addGlow(cx - 12, baseY - 32, 24, 32, glow, 0.55);
      break;
    }

    case 'ramen_stall': {
      stampEllipseShadow(buf, cx, baseY + 2, 22, 6, 0.45);
      fillRectPx(buf, cx - 20, baseY - 16, 40, 16, PALETTE.ink);
      fillRectPx(buf, cx - 19, baseY - 15, 38, 14, PALETTE.woodWarm);
      fillRectPx(buf, cx - 19, baseY - 15, 38, 3, rampHex(PALETTE.woodWarm, 0.25));
      fillRectPx(buf, cx - 4, baseY - 18, 8, 4, PALETTE.crosswalk);
      fillRectPx(buf, cx - 3, baseY - 17, 6, 2, PALETTE.neonAmber);
      fillRectPx(buf, cx - 19, baseY - 36, 3, 21, PALETTE.metalDark);
      fillRectPx(buf, cx + 16, baseY - 36, 3, 21, PALETTE.metalDark);
      fillRectPx(buf, cx - 25, baseY - 42, 50, 10, PALETTE.ink);
      fillRectPx(buf, cx - 24, baseY - 41, 48, 8, PALETTE.neonPink);
      for (let ax = cx - 22; ax < cx + 22; ax += 8) {
        fillRectPx(buf, ax, baseY - 41, 4, 8, rampHex(PALETTE.neonPink, 0.22));
      }
      fillRectPx(buf, cx - 16, baseY - 31, 6, 7, PALETTE.neonAmber);
      fillRectPx(buf, cx + 10, baseY - 31, 6, 7, PALETTE.neonAmber);
      addGlow(cx - 16, baseY - 31, 6, 7, PALETTE.neonAmber, 0.78);
      addGlow(cx + 10, baseY - 31, 6, 7, PALETTE.neonAmber, 0.78);
      break;
    }

    case 'vending': {
      stampEllipseShadow(buf, cx, baseY + 1, 13, 4, 0.42);
      fillRectPx(buf, cx - 12, baseY - 34, 24, 34, PALETTE.ink);
      fillRectPx(buf, cx - 11, baseY - 33, 22, 32, PALETTE.metalMid);
      fillRectPx(buf, cx - 8, baseY - 29, 16, 18, '#07263b');
      const cols = [PALETTE.neonPink, PALETTE.neonYellow, PALETTE.neonCyan, PALETTE.neonGreen];
      for (let r = 0; r < 3; r++) {
        for (let c = 0; c < 3; c++) {
          fillRectPx(buf, cx - 6 + c * 5, baseY - 27 + r * 5, 3, 3, cols[(r + c) % cols.length]);
        }
      }
      fillRectPx(buf, cx - 8, baseY - 8, 16, 4, PALETTE.ink);
      addGlow(cx - 8, baseY - 29, 16, 18, PALETTE.neonCyan, 0.45);
      break;
    }

    case 'streetlamp': {
      stampEllipseShadow(buf, cx, baseY + 1, 7, 3, 0.4);
      fillRectPx(buf, cx - 2, baseY - 46, 4, 46, PALETTE.metalDark);
      fillRectPx(buf, cx - 1, baseY - 46, 1, 46, PALETTE.metalLight);
      fillRectPx(buf, cx - 2, baseY - 46, 14, 3, PALETTE.metalMid);
      fillRectPx(buf, cx + 8, baseY - 43, 5, 3, PALETTE.neonYellow);
      addGlow(cx + 5, baseY - 45, 11, 7, PALETTE.neonYellow, 0.85);
      break;
    }

    case 'holo_sign': {
      stampEllipseShadow(buf, cx, baseY + 1, 8, 3, 0.4);
      fillRectPx(buf, cx - 2, baseY - 30, 4, 30, PALETTE.metalMid);
      fillRectPx(buf, cx - 18, baseY - 50, 36, 20, PALETTE.neonPink);
      fillRectPx(buf, cx - 14, baseY - 44, 28, 3, PALETTE.neonCyan);
      fillRectPx(buf, cx - 10, baseY - 37, 20, 3, PALETTE.neonYellow);
      addGlow(cx - 19, baseY - 51, 38, 22, PALETTE.neonPink, 0.65);
      break;
    }
  }

  return {
    tex: bufferToTexture(buf),
    emissive: hasEmissive ? bufferToTexture(eBuf) : undefined
  };
}

export function bakeCarStamp(kind: CarKind): { tex: Texture; emissive: Texture } {
  const w = 64;
  const h = 36;
  const buf = createPixelBuffer(w, h);
  const eBuf = createPixelBuffer(w, h);

  const body =
    kind === 'car_taxi'
      ? PALETTE.neonYellow
      : kind === 'car_cyber'
      ? PALETTE.neonCyan
      : PALETTE.neonPurple;

  stampEllipseShadow(buf, 32, 30, 26, 5, 0.45);
  fillRectPx(buf, 6, 10, 52, 18, PALETTE.ink);
  fillRectPx(buf, 7, 11, 50, 16, body);
  fillRectPx(buf, 7, 22, 50, 5, rampHex(body, -0.35));
  fillRectPx(buf, 17, 12, 28, 7, '#101b36');
  fillRectPx(buf, 20, 13, 20, 3, '#29f0ff');
  fillRectPx(buf, 12, 25, 9, 6, PALETTE.ink);
  fillRectPx(buf, 43, 25, 9, 6, PALETTE.ink);
  fillRectPx(buf, 55, 16, 3, 5, '#ffffff');
  fillRectPx(buf, 6, 16, 3, 5, PALETTE.neonPink);

  stampGlowHalo(eBuf, 54, 15, 6, 7, '#fff6b8', 0.85);
  stampGlowHalo(eBuf, 4, 15, 6, 7, PALETTE.neonPink, 0.75);

  return {
    tex: bufferToTexture(buf),
    emissive: bufferToTexture(eBuf)
  };
}

export function bakeDecalStamp(kind: DecalKind): Texture {
  const buf = createPixelBuffer(48, 24);
  const cx = 24;
  const cy = 12;

  switch (kind) {
    case 'rug_shadow':
      fillRectPx(buf, 4, 4, 40, 16, 'rgba(16, 12, 32, 0.32)');
      break;
    case 'cable_strip':
      fillRectPx(buf, 2, 10, 44, 3, PALETTE.ink);
      fillRectPx(buf, 4, 11, 18, 1, PALETTE.neonCyan);
      fillRectPx(buf, 24, 11, 18, 1, PALETTE.neonPink);
      break;
    case 'neon_spill_cyan':
    case 'neon_spill_pink':
    case 'neon_spill_yellow':
      stampEllipseShadow(buf, cx, cy, 18, 8, 0.16);
      break;
    case 'puddle_ripple':
      stampEllipseShadow(buf, cx, cy, 14, 6, 0.25);
      break;
    case 'trash_bag':
      stampEllipseShadow(buf, cx, cy + 4, 8, 3, 0.4);
      fillRectPx(buf, cx - 6, cy - 3, 12, 8, '#232a42');
      fillRectPx(buf, cx - 4, cy - 2, 4, 3, '#3d4a73');
      break;
    case 'flyer_scatter':
      fillRectPx(buf, cx - 8, cy - 2, 5, 3, PALETTE.neonYellow);
      fillRectPx(buf, cx + 2, cy + 1, 6, 3, PALETTE.neonCyan);
      fillRectPx(buf, cx - 1, cy - 4, 4, 3, PALETTE.neonPink);
      break;
  }

  return bufferToTexture(buf);
}
