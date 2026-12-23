import { TILE_H, TILE_W } from '../config/constants';

export function gridToIso(gx: number, gy: number): { x: number; y: number } {
  return {
    x: (gx - gy) * (TILE_W / 2),
    y: (gx + gy) * (TILE_H / 2)
  };
}

export function isoToGrid(ix: number, iy: number): { x: number; y: number } {
  const halfW = TILE_W / 2;
  const halfH = TILE_H / 2;
  return {
    x: (ix / halfW + iy / halfH) / 2,
    y: (iy / halfH - ix / halfW) / 2
  };
}

export function distanceGrid(ax: number, ay: number, bx: number, by: number): number {
  return Math.hypot(ax - bx, ay - by);
}
