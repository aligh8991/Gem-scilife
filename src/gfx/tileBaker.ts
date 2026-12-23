import { Texture } from 'pixi.js';
import { TILE_H, TILE_W } from '../config/constants';
import { PALETTE, rampHex } from '../config/palette';
import type { TileKind } from '../types';
import { bayerPick, bufferToTexture, createPixelBuffer, mulberry32, putPx } from './pixelArtCore';

function inDiamond(x: number, y: number, cx: number, topY: number, w: number, h: number): boolean {
  const cy = topY + h / 2;
  return Math.abs(x - cx) / (w / 2) + Math.abs(y - cy) / (h / 2) <= 1.0;
}

export function bakeTileStamp(kind: TileKind): Texture {
  const buf = createPixelBuffer(TILE_W, TILE_H);
  const cx = TILE_W / 2;
  const rand = mulberry32(kind.length * 911 + kind.charCodeAt(0) * 53);

  if (kind === 'void') return bufferToTexture(buf);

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
        if (edge < 0.04) color = rampHex(PALETTE.aptFloorA, -0.35);
        else if (seam) color = rampHex(PALETTE.aptFloorA, -0.28);
        else {
          const base = plank ? PALETTE.aptFloorB : PALETTE.aptFloorA;
          color = rampHex(base, bayerPick(x, y, 0.35 + (n > 0.86 ? 0.25 : 0)) ? 0.14 : -0.06);
        }
      } else if (kind === 'floor_apt_rug') {
        const trim = edge < 0.14 && edge >= 0.06;
        if (edge < 0.05) color = rampHex(PALETTE.aptRugA, -0.4);
        else if (trim) color = (x + y) % 6 === 0 ? PALETTE.neonYellow : PALETTE.neonPink;
        else {
          const weave = ((x + y) & 1) === 0;
          color = rampHex(weave ? PALETTE.aptRugB : PALETTE.aptRugA, weave ? 0.12 : -0.1);
        }
      } else if (kind === 'floor_street') {
        const wetBand = Math.abs(y - 14 + Math.sin(x * 0.14) * 2.5) < 3.2;
        if (edge < 0.03) color = rampHex(PALETTE.asphaltA, -0.3);
        else if (wetBand) {
          const streak =
            (x + y * 2) % 13 === 0 ? PALETTE.neonCyan : (x + y) % 17 === 0 ? PALETTE.neonPink : PALETTE.asphaltWet;
          color = n > 0.78 ? rampHex(streak, -0.25, 0.85) : rampHex(PALETTE.asphaltWet, 0.08);
        } else {
          color = rampHex(bayerPick(x, y, 0.28) ? PALETTE.asphaltB : PALETTE.asphaltA, n > 0.96 ? 0.2 : -0.08);
        }
      } else if (kind === 'floor_crosswalk') {
        const bar = Math.abs(u) < 0.55 && Math.abs(v) < 0.85 && Math.floor((v + 1) * 3) % 2 === 0;
        color = bar ? rampHex(PALETTE.crosswalk, n < 0.12 ? -0.25 : 0.15) : PALETTE.asphaltA;
      } else if (kind === 'floor_sidewalk') {
        const curb = edge < 0.09;
        const seam = Math.abs(u % 1) < 0.04 || Math.abs(v % 1) < 0.04;
        if (edge < 0.04) color = rampHex(PALETTE.sidewalkA, -0.4);
        else if (curb) color = y > TILE_H / 2 ? rampHex(PALETTE.sidewalkA, -0.32) : rampHex(PALETTE.sidewalkB, 0.24);
        else if (seam) color = rampHex(PALETTE.sidewalkA, -0.34);
        else color = rampHex(bayerPick(x, y, 0.42) ? PALETTE.sidewalkB : PALETTE.sidewalkA, n > 0.93 ? 0.18 : -0.06);
      }

      putPx(buf, x, y, color);
    }
  }

  return bufferToTexture(buf);
}
