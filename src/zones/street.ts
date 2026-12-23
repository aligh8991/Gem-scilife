import type { TileCell, ZoneData } from '../types';

export function createStreetZone(): ZoneData {
  const width = 11;
  const height = 10;
  const cells: TileCell[][] = [];

  for (let y = 0; y < height; y++) {
    const row: TileCell[] = [];
    for (let x = 0; x < width; x++) {
      const isSidewalk = y <= 2;
      const isCrosswalk = !isSidewalk && y === 6 && x >= 4 && x <= 7;
      row.push({
        x,
        y,
        kind: isSidewalk ? 'floor_sidewalk' : isCrosswalk ? 'floor_crosswalk' : 'floor_street',
        solid: false
      });
    }
    cells.push(row);
  }

  for (let x = 0; x < width; x++) {
    cells[0][x].prop = 'wall_street';
    cells[0][x].solid = true;
  }

  cells[0][2].prop = 'door_to_apt';
  cells[0][2].solid = true;
  cells[0][2].interactable = {
    id: 'door_to_apt',
    label: 'MEGABUILDING LOBBY',
    description: 'Return to your Orbital Suite.',
    actionLabel: 'GO HOME',
    energyDelta: 0,
    creditsDelta: 0,
    minutesCost: 10,
    targetZone: 'apartment',
    targetSpawn: { x: 8, y: 1 }
  };

  cells[1][5].prop = 'ramen_stall';
  cells[1][5].solid = true;
  cells[1][5].interactable = {
    id: 'ramen_stall',
    label: 'KABUKI RAMEN STALL',
    description: 'Hot synthetic noodles on a rainy curb.',
    actionLabel: 'EAT (+42 EN, -€$25)',
    energyDelta: 42,
    creditsDelta: -25,
    minutesCost: 45
  };

  cells[1][9].prop = 'vending';
  cells[1][9].solid = true;
  cells[1][9].interactable = {
    id: 'vending',
    label: 'NI-COLA VENDING',
    description: 'Grab a cold energy drink.',
    actionLabel: 'BUY (+18 EN, -€$10)',
    energyDelta: 18,
    creditsDelta: -10,
    minutesCost: 5
  };

  cells[2][1].prop = 'streetlamp';
  cells[2][1].solid = true;

  cells[2][7].prop = 'streetlamp';
  cells[2][7].solid = true;

  cells[8][1].prop = 'holo_sign';
  cells[8][1].solid = true;

  return {
    id: 'street',
    name: 'NEON STREET DISTRICT',
    width,
    height,
    spawn: { x: 2, y: 3 },
    cells,
    decals: [
      { kind: 'neon_spill_pink', x: 5, y: 2, alpha: 0.6 },
      { kind: 'neon_spill_yellow', x: 2, y: 3, alpha: 0.55 },
      { kind: 'puddle_ripple', x: 4, y: 5, alpha: 0.65 },
      { kind: 'puddle_ripple', x: 8, y: 7, alpha: 0.55 },
      { kind: 'trash_bag', x: 1, y: 2, alpha: 0.85 },
      { kind: 'flyer_scatter', x: 6, y: 6, alpha: 0.7 }
    ]
  };
}
