import type { TileCell, ZoneData } from '../types';

export function createStreetZone(): ZoneData {
  const width = 10;
  const height = 10;
  const cells: TileCell[][] = [];

  for (let y = 0; y < height; y++) {
    const row: TileCell[] = [];
    for (let x = 0; x < width; x++) {
      const isSidewalk = y <= 2 || x <= 2;
      const isCrosswalk = !isSidewalk && y === 5 && x >= 4 && x <= 7;
      row.push({
        x,
        y,
        kind: isSidewalk ? 'floor_sidewalk' : isCrosswalk ? 'floor_crosswalk' : 'floor_street',
        solid: false
      });
    }
    cells.push(row);
  }

  // Background skyline wall
  for (let x = 0; x < width; x++) {
    cells[0][x].prop = 'wall_street';
    cells[0][x].solid = true;
  }

  // Return Door to Apartment
  cells[1][1].prop = 'door_to_apt';
  cells[1][1].solid = true;
  cells[1][1].interactable = {
    id: 'door_to_apt',
    label: 'MEGABUILDING LOBBY',
    description: 'Return to your apartment.',
    actionLabel: 'GO HOME',
    energyDelta: 0,
    creditsDelta: 0,
    minutesCost: 10,
    targetZone: 'apartment',
    targetSpawn: { x: 6, y: 4 }
  };

  // Street Ramen Stall
  cells[2][5].prop = 'ramen_stall';
  cells[2][5].solid = true;
  cells[2][5].interactable = {
    id: 'ramen_stall',
    label: 'KABUKI RAMEN STALL',
    description: 'Hot synthetic noodles on a rainy curb.',
    actionLabel: 'EAT (+40 EN, -€$25)',
    energyDelta: 40,
    creditsDelta: -25,
    minutesCost: 45
  };

  // Vending Machine
  cells[2][8].prop = 'vending';
  cells[2][8].solid = true;
  cells[2][8].interactable = {
    id: 'vending',
    label: 'NI-COLA VENDING',
    description: 'Grab a cold energy drink.',
    actionLabel: 'BUY (+18 EN, -€$10)',
    energyDelta: 18,
    creditsDelta: -10,
    minutesCost: 5
  };

  // Streetlamps & Holo Signs (2.5D depth occlusion props)
  cells[4][2].prop = 'streetlamp';
  cells[4][2].solid = true;

  cells[7][2].prop = 'holo_sign';
  cells[7][2].solid = true;

  cells[4][7].prop = 'streetlamp';
  cells[4][7].solid = true;

  return {
    id: 'street',
    name: 'NEON STREET DISTRICT',
    width,
    height,
    spawn: { x: 2, y: 2 },
    cells
  };
}
