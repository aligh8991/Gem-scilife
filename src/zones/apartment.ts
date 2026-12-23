import type { TileCell, ZoneData } from '../types';

export function createApartmentZone(): ZoneData {
  const width = 9;
  const height = 8;
  const cells: TileCell[][] = [];

  for (let y = 0; y < height; y++) {
    const row: TileCell[] = [];
    for (let x = 0; x < width; x++) {
      const isRug = x >= 3 && x <= 5 && y >= 3 && y <= 5;
      row.push({
        x,
        y,
        kind: isRug ? 'floor_apt_rug' : 'floor_apt',
        solid: false
      });
    }
    cells.push(row);
  }

  // Enclosing walls (top, left, and properly oriented right wall)
  cells[0][0].prop = 'wall_apt_corner_tl';
  cells[0][0].solid = true;
  cells[0][width - 1].prop = 'wall_apt_corner_tr';
  cells[0][width - 1].solid = true;

  for (let x = 1; x < width - 1; x++) {
    cells[0][x].prop = x === 3 || x === 5 ? 'wall_window' : 'wall_apt_top';
    cells[0][x].solid = true;
  }

  for (let y = 1; y < height; y++) {
    cells[y][0].prop = 'wall_apt_left';
    cells[y][0].solid = true;
    cells[y][width - 1].prop = 'wall_apt_right';
    cells[y][width - 1].solid = true;
  }

  // Bed tucked cleanly in back-left sleeping nook
  cells[2][1].prop = 'bed';
  cells[2][1].solid = true;
  cells[2][1].interactable = {
    id: 'bed',
    label: 'MEGABUILDING BED',
    description: 'Rest to restore full Energy.',
    actionLabel: 'SLEEP (+85 EN, +6h)',
    energyDelta: 85,
    creditsDelta: 0,
    minutesCost: 360
  };

  // Fridge flush against top wall
  cells[1][2].prop = 'fridge';
  cells[1][2].solid = true;
  cells[1][2].interactable = {
    id: 'fridge',
    label: 'SYNTH-COFFEE FRIDGE',
    description: 'Quick caffeine boost.',
    actionLabel: 'DRINK (+25 EN, -€$15)',
    energyDelta: 25,
    creditsDelta: -15,
    minutesCost: 20
  };

  // Cyberdeck Terminal against top wall
  cells[1][6].prop = 'terminal';
  cells[1][6].solid = true;
  cells[1][6].interactable = {
    id: 'terminal',
    label: 'CYBERDECK TERMINAL',
    description: 'Run a quick netrunner gig for Eurodollars.',
    actionLabel: 'NETRUN (+€$120, -25 EN)',
    energyDelta: -25,
    creditsDelta: 120,
    minutesCost: 120
  };

  // Exit door cleanly on top wall right side
  cells[0][7].prop = 'door_to_street';
  cells[0][7].solid = true;
  cells[0][7].interactable = {
    id: 'door_to_street',
    label: 'ELEVATOR TO STREET',
    description: 'Head down to the Neon Street District.',
    actionLabel: 'EXIT TO STREET',
    energyDelta: 0,
    creditsDelta: 0,
    minutesCost: 10,
    targetZone: 'street',
    targetSpawn: { x: 2, y: 3 }
  };

  return {
    id: 'apartment',
    name: 'MEGABUILDING APT',
    width,
    height,
    spawn: { x: 4, y: 4 },
    cells,
    decals: [
      { kind: 'rug_shadow', x: 4, y: 4, alpha: 0.35 },
      { kind: 'cable_strip', x: 2, y: 1, alpha: 0.85 },
      { kind: 'neon_spill_cyan', x: 3, y: 1, alpha: 0.6 },
      { kind: 'neon_spill_yellow', x: 7, y: 1, alpha: 0.5 }
    ]
  };
}
