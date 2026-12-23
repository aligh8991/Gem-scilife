import { Texture } from 'pixi.js';
import { TILE_SIZE } from '../config/constants';
import { PALETTE, rampHex } from '../config/palette';
import type { TileKind } from '../types';
import { bayerPick, bufferToTexture, createPixelBuffer, mulberry32, putPx } from './pixelArtCore';

export function bakeTileStamp(
  kind: TileKind,
  overrides?: { floorColor?: string; rugColor?: string }
): Texture {
  const buf = createPixelBuffer(TILE_SIZE, TILE_SIZE);
  const rand = mulberry32(kind.length * 733 + kind.charCodeAt(0) * 97);

  if (kind === 'void') return bufferToTexture(buf);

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
          color = rampHex(floorBase, -0.34);
        } else {
          const alt = plankRow % 2 === 0 ? 0.08 : -0.04;
          const grain = bayerPick(x, y, 0.28 + (n > 0.88 ? 0.22 : 0)) ? 0.1 : -0.06;
          color = rampHex(floorBase, alt + grain);
        }
      } else if (kind === 'floor_apt_rug') {
        const border = x === 0 || x === 31 || y === 0 || y === 31;
        const innerTrim = x === 2 || x === 29 || y === 2 || y === 29;
        if (border) color = rampHex(rugBase, -0.42);
        else if (innerTrim) color = (x + y) % 4 === 0 ? PALETTE.neonYellow : PALETTE.neonPink;
        else color = rampHex(rugBase, ((x + y) & 1) === 0 ? 0.14 : -0.08);
      } else if (kind === 'floor_lounge') {
        const grid = x % 16 === 0 || y % 16 === 0;
        color = grid ? '#293252' : rampHex('#1a2238', bayerPick(x, y, 0.25) ? 0.08 : -0.05);
      } else if (kind === 'floor_lab') {
        const circuit = x === 16 || y === 16;
        color = circuit ? '#194d5c' : rampHex('#131b2b', bayerPick(x, y, 0.2) ? 0.06 : -0.06);
        if (x === 16 && y % 8 === 0) color = PALETTE.neonCyan;
      } else if (kind === 'floor_street') {
        const wetBand = Math.abs(y - 16 + Math.sin(x * 0.25) * 3) < 4;
        if (wetBand && n > 0.72) {
          const neon =
            (x + y * 3) % 19 === 0 ? PALETTE.neonCyan : (x + y) % 23 === 0 ? PALETTE.neonPink : PALETTE.asphaltWet;
          color = rampHex(neon, -0.22);
        } else {
          color = rampHex(bayerPick(x, y, 0.3) ? PALETTE.asphaltB : PALETTE.asphaltA, n > 0.94 ? 0.16 : -0.06);
        }
      } else if (kind === 'floor_crosswalk') {
        const stripe = y >= 5 && y <= 26 && Math.floor(x / 6) % 2 === 0;
        color = stripe
          ? rampHex(PALETTE.crosswalk, n < 0.15 ? -0.22 : 0.08)
          : rampHex(PALETTE.asphaltA, n > 0.9 ? 0.1 : -0.05);
      } else if (kind === 'floor_sidewalk') {
        const seam = x === 0 || y === 0 || (x === 16 && y % 2 === 0);
        const curbBottom = y >= 29;
        if (seam) color = rampHex(PALETTE.sidewalkA, -0.35);
        else if (curbBottom) color = rampHex(PALETTE.sidewalkA, -0.25);
        else color = rampHex(bayerPick(x, y, 0.4) ? PALETTE.sidewalkB : PALETTE.sidewalkA, n > 0.92 ? 0.14 : -0.05);
      }

      putPx(buf, x, y, color);
    }
  }

  return bufferToTexture(buf);
}
