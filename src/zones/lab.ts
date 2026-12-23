import type { TileCell, ZoneData } from '../types';

export function createLabZone(): ZoneData {
  const width = 9;
  const height = 7;
  const cells: TileCell[][] = [];

  for (let y = 0; y < height; y++) {
    const row: TileCell[] = [];
    for (let x = 0; x < width; x++) {
      row.push({ x, y, kind: 'floor_lab', solid: false });
    }
    cells.push(row);
  }

  cells[0][0].prop = 'wall_apt_corner_tl';
  cells[0][0].solid = true;
  cells[0][width - 1].prop = 'wall_apt_corner_tr';
  cells[0][width - 1].solid = true;

  for (let x = 1; x < width - 1; x++) {
    cells[0][x].prop = x === 4 ? 'wall_window' : 'wall_apt_top';
    cells[0][x].solid = true;
  }

  for (let y = 1; y < height; y++) {
    cells[y][0].prop = 'wall_apt_left';
    cells[y][0].solid = true;
    cells[y][width - 1].prop = 'wall_apt_right';
    cells[y][width - 1].solid = true;
  }

  cells[4][width - 1].prop = 'door_to_apt';
  cells[4][width - 1].solid = true;
  cells[4][width - 1].interactable = {
    id: 'door_to_apt',
    label: 'ORBITAL SUITE',
    description: 'Return to the main apartment.',
    actionLabel: 'BACK TO SUITE',
    energyDelta: 0,
    creditsDelta: 0,
    minutesCost: 3,
    targetZone: 'apartment',
    targetSpawn: { x: 1, y: 4 }
  };

  return {
    id: 'lab',
    name: 'CYBER LAB',
    width,
    height,
    spawn: { x: 7, y: 4 },
    cells,
    decals: [
      { kind: 'cable_strip', x: 3, y: 2, alpha: 0.9 },
      { kind: 'neon_spill_cyan', x: 4, y: 3, alpha: 0.65 }
    ]
  };
}
