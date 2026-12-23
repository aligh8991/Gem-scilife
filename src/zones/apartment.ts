import type { TileCell, ZoneData } from '../types';

export function createApartmentZone(): ZoneData {
  const width = 8;
  const height = 8;
  const cells: TileCell[][] = [];

  for (let y = 0; y < height; y++) {
    const row: TileCell[] = [];
    for (let x = 0; x < width; x++) {
      const isRug = x >= 2 && x <= 5 && y >= 2 && y <= 5;
      row.push({
        x,
        y,
        kind: isRug ? 'floor_apt_rug' : 'floor_apt',
        solid: false
      });
    }
    cells.push(row);
  }

  // Back walls with Night City neon window
  for (let x = 0; x < width; x++) {
    cells[0][x].prop = x === 3 || x === 4 ? 'wall_window' : 'wall_apt';
    cells[0][x].solid = true;
  }
  for (let y = 1; y < height; y++) {
    cells[y][0].prop = 'wall_apt';
    cells[y][0].solid = true;
  }

  // Bed (Sleep / Energy)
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

  // Cyberdeck Terminal (Gigs / Activities)
  cells[1][5].prop = 'terminal';
  cells[1][5].solid = true;
  cells[1][5].interactable = {
    id: 'terminal',
    label: 'CYBERDECK TERMINAL',
    description: 'Run a quick netrunner gig for Eurodollars.',
    actionLabel: 'NETRUN (+€$120, -25 EN)',
    energyDelta: -25,
    creditsDelta: 120,
    minutesCost: 120
  };

  // Fridge / Synth-Coffee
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

  // Door to Neon Street District
  cells[4][7].prop = 'door_to_street';
  cells[4][7].solid = true;
  cells[4][7].interactable = {
    id: 'door_to_street',
    label: 'ELEVATOR TO STREET',
    description: 'Head down to the Neon Street District.',
    actionLabel: 'EXIT TO STREET',
    energyDelta: 0,
    creditsDelta: 0,
    minutesCost: 10,
    targetZone: 'street',
    targetSpawn: { x: 2, y: 2 }
  };

  return {
    id: 'apartment',
    name: 'MEGABUILDING APT',
    width,
    height,
    spawn: { x: 3, y: 3 },
    cells
  };
}
