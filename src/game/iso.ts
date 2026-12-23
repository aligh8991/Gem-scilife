import { TILE_SIZE } from '../config/constants';
import type { GridPoint } from '../types';

export function gridToIso(gx: number, gy: number): { x: number; y: number } {
  return {
    x: gx * TILE_SIZE,
    y: gy * TILE_SIZE
  };
}

export function isoToGrid(sx: number, sy: number): GridPoint {
  return {
    x: sx / TILE_SIZE,
    y: sy / TILE_SIZE
  };
}

export function distanceGrid(ax: number, ay: number, bx: number, by: number): number {
  return Math.hypot(ax - bx, ay - by);
}
