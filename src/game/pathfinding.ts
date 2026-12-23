import type { GridPoint, ZoneData } from '../types';

const DIRS: GridPoint[] = [
  { x: 1, y: 0 },
  { x: -1, y: 0 },
  { x: 0, y: 1 },
  { x: 0, y: -1 }
];

export function findPath(zone: ZoneData, start: GridPoint, goal: GridPoint): GridPoint[] {
  const sx = Math.round(start.x);
  const sy = Math.round(start.y);
  const gx = Math.round(goal.x);
  const gy = Math.round(goal.y);

  if (gx < 0 || gy < 0 || gx >= zone.width || gy >= zone.height) return [];
  if (sx === gx && sy === gy) return [];

  const targetCell = zone.cells[gy][gx];
  if (targetCell.solid) return [];

  const key = (x: number, y: number) => `${x},${y}`;
  const open: GridPoint[] = [{ x: sx, y: sy }];
  const cameFrom = new Map<string, GridPoint>();
  const gScore = new Map<string, number>([[key(sx, sy), 0]]);
  const fScore = new Map<string, number>([
    [key(sx, sy), Math.abs(gx - sx) + Math.abs(gy - sy)]
  ]);
  const closed = new Set<string>();

  while (open.length > 0) {
    let bestIdx = 0;
    let bestF = fScore.get(key(open[0].x, open[0].y)) ?? Infinity;
    for (let i = 1; i < open.length; i++) {
      const f = fScore.get(key(open[i].x, open[i].y)) ?? Infinity;
      if (f < bestF) {
        bestF = f;
        bestIdx = i;
      }
    }

    const current = open.splice(bestIdx, 1)[0];
    if (current.x === gx && current.y === gy) {
      const path: GridPoint[] = [];
      let curr: GridPoint | undefined = current;
      while (curr && !(curr.x === sx && curr.y === sy)) {
        path.unshift(curr);
        curr = cameFrom.get(key(curr.x, curr.y));
      }
      return path;
    }

    closed.add(key(current.x, current.y));

    for (const d of DIRS) {
      const nx = current.x + d.x;
      const ny = current.y + d.y;
      if (nx < 0 || ny < 0 || nx >= zone.width || ny >= zone.height) continue;
      if (zone.cells[ny][nx].solid) continue;

      const nk = key(nx, ny);
      if (closed.has(nk)) continue;

      const tentativeG = (gScore.get(key(current.x, current.y)) ?? Infinity) + 1;
      if (tentativeG < (gScore.get(nk) ?? Infinity)) {
        cameFrom.set(nk, current);
        gScore.set(nk, tentativeG);
        fScore.set(nk, tentativeG + Math.abs(gx - nx) + Math.abs(gy - ny));
        if (!open.some((p) => p.x === nx && p.y === ny)) {
          open.push({ x: nx, y: ny });
        }
      }
    }
  }

  return [];
}
