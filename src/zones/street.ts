import type { TileCell, ZoneData } from '../types';

export function createStreetZone(): ZoneData {
  const width = 10;
  const height = 10;
  const cells: TileCell[][] = [];

  for (let y = 0; y < height; y++) {
    const row: TileCell[] = [];
    for (let x = 0; x < width; x++) {
      const isSidewalk = y <= 2 || x <= 1;
      const isCrosswalk = !isSidewalk && y === 5 && x >= 3 && x <= 7;
      row.push({
        x,
        y,
        kind: isSidewalk ? 'floor_sidewalk' : isCrosswalk ? 'floor_crosswalk' : 'floor_street',
        solid: false
      });
    }
    cells.push(row);
  }

  // Tall Night City street facade wall
  for (let x = 0; x < width; x++) {
    cells[0][x].prop = 'wall_street';
    cells[0][x].solid = true;
  }

  // Megabuilding Lobby Door recessed cleanly into the background facade
  cells[0][2].prop = 'door_to_apt';
  cells[0][2].solid = true;
  cells[0][2].interactable = {
    id: 'door_to_apt',
    label: 'MEGABUILDING LOBBY',
    description: 'Return to your apartment.',
    actionLabel: 'GO HOME',
    energyDelta: 0,
    creditsDelta: 0,
    minutesCost: 10,
    targetZone: 'apartment',
    targetSpawn: { x: 6, y: 1 }
  };

  // Street Ramen Stall neatly tucked on the upper sidewalk
  cells[1][5].prop = 'ramen_stall';
  cells[1][5].solid = true;
  cells[1][5].interactable = {
    id: 'ramen_stall',
    label: 'KABUKI RAMEN STALL',
    description: 'Hot synthetic noodles on a rainy curb.',
    actionLabel: 'EAT (+40 EN, -€$25)',
    energyDelta: 40,
    creditsDelta: -25,
    minutesCost: 45
  };

  // Ni-Cola Vending Machine flush on the sidewalk right side
  cells[1][8].prop = 'vending';
  cells[1][8].solid = true;
  cells[1][8].interactable = {
    id: 'vending',
    label: 'NI-COLA VENDING',
    description: 'Grab a cold energy drink.',
    actionLabel: 'BUY (+18 EN, -€$10)',
    energyDelta: 18,
    creditsDelta: -10,
    minutesCost: 5
  };

  // Curbside streetlamps & glowing holo-sign aligned cleanly along the sidewalk edge
  cells[2][1].prop = 'streetlamp';
  cells[2][1].solid = true;

  cells[6][1].prop = 'holo_sign';
  cells[6][1].solid = true;

  cells[2][7].prop = 'streetlamp';
  cells[2][7].solid = true;

  return {
    id: 'street',
    name: 'NEON STREET DISTRICT',
    width,
    height,
    spawn: { x: 2, y: 2 },
    cells
  };
}
