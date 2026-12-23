import type { TileCell, ZoneData } from '../types';

export function createApartmentZone(): ZoneData {
  const width = 10;
  const height = 8;
  const cells: TileCell[][] = [];

  for (let y = 0; y < height; y++) {
    const row: TileCell[] = [];
    for (let x = 0; x < width; x++) {
      const isRug = x >= 4 && x <= 6 && y >= 3 && y <= 5;
      row.push({
        x,
        y,
        kind: isRug ? 'floor_apt_rug' : 'floor_apt',
        solid: false
      });
    }
    cells.push(row);
  }

  cells[0][0].prop = 'wall_apt_corner_tl';
  cells[0][0].solid = true;
  cells[0][width - 1].prop = 'wall_apt_corner_tr';
  cells[0][width - 1].solid = true;

  for (let x = 1; x < width - 1; x++) {
    cells[0][x].prop = x === 3 || x === 6 ? 'wall_window' : 'wall_apt_top';
    cells[0][x].solid = true;
  }

  for (let y = 1; y < height; y++) {
    cells[y][0].prop = 'wall_apt_left';
    cells[y][0].solid = true;
    cells[y][width - 1].prop = 'wall_apt_right';
    cells[y][width - 1].solid = true;
  }

  // Exit to Street
  cells[0][8].prop = 'door_to_street';
  cells[0][8].solid = true;
  cells[0][8].interactable = {
    id: 'door_to_street',
    label: 'AIRLOCK TO STREET',
    description: 'Descend to the Neon Street District.',
    actionLabel: 'EXIT TO STREET',
    energyDelta: 0,
    creditsDelta: 0,
    minutesCost: 10,
    targetZone: 'street',
    targetSpawn: { x: 2, y: 3 }
  };

  // Door to Sky Lounge (right side)
  cells[4][width - 1].prop = 'door_to_lounge';
  cells[4][width - 1].solid = true;
  cells[4][width - 1].interactable = {
    id: 'door_to_lounge',
    label: 'SKY LOUNGE',
    description: 'Step into the panoramic sci-fi lounge.',
    actionLabel: 'ENTER LOUNGE',
    energyDelta: 0,
    creditsDelta: 0,
    minutesCost: 3,
    targetZone: 'lounge',
    targetSpawn: { x: 2, y: 4 }
  };

  // Door to Cyber Lab (left side)
  cells[4][0].prop = 'door_to_lab';
  cells[4][0].solid = true;
  cells[4][0].interactable = {
    id: 'door_to_lab',
    label: 'CYBER LAB',
    description: 'Enter your holographic workshop & cryo bay.',
    actionLabel: 'ENTER LAB',
    energyDelta: 0,
    creditsDelta: 0,
    minutesCost: 3,
    targetZone: 'lab',
    targetSpawn: { x: 7, y: 4 }
  };

  return {
    id: 'apartment',
    name: 'ORBITAL SUITE',
    width,
    height,
    spawn: { x: 5, y: 4 },
    cells,
    decals: [
      { kind: 'rug_shadow', x: 5, y: 4, alpha: 0.35 },
      { kind: 'cable_strip', x: 2, y: 1, alpha: 0.85 },
      { kind: 'neon_spill_cyan', x: 3, y: 1, alpha: 0.6 },
      { kind: 'neon_spill_yellow', x: 7, y: 1, alpha: 0.5 }
    ]
  };
}
