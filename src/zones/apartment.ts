import type { TileCell, ZoneData } from '../types';

export function createApartmentZone(): ZoneData {
  const width = 8;
  const height = 8;
  const cells: TileCell[][] = [];

  for (let y = 0; y < height; y++) {
    const row: TileCell[] = [];
    for (let x = 0; x < width; x++) {
      const isRug = x >= 2 && x <= 5 && y >= 3 && y <= 6;
      row.push({
        x,
        y,
        kind: isRug ? 'floor_apt_rug' : 'floor_apt',
        solid: false
      });
    }
    cells.push(row);
  }

  // Seamless L-corner join
  cells[0][0].prop = 'wall_apt_corner';
  cells[0][0].solid = true;

  // Continuous back-right wall with twin Night City skyline windows
  for (let x = 1; x < width; x++) {
    cells[0][x].prop = x === 3 || x === 4 ? 'wall_window' : 'wall_apt';
    cells[0][x].solid = true;
  }

  // Continuous back-left wall (oriented along Y — no more picket-fence gaps!)
  for (let y = 1; y < height; y++) {
    cells[y][0].prop = 'wall_apt_left';
    cells[y][0].solid = true;
  }

  // Bed tucked flush in the back-left sleeping nook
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

  // Synth-Coffee Fridge flush against back wall (left side)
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

  // Cyberdeck Terminal desk flush against back wall (right side)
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

  // Elevator Exit Door recessed cleanly into the back wall right corner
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
    targetSpawn: { x: 2, y: 2 }
  };

  return {
    id: 'apartment',
    name: 'MEGABUILDING APT',
    width,
    height,
    spawn: { x: 3, y: 4 },
    cells
  };
}
