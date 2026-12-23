export type ZoneId = 'apartment' | 'street';

export type TileKind =
  | 'floor_apt'
  | 'floor_apt_rug'
  | 'floor_street'
  | 'floor_crosswalk'
  | 'floor_sidewalk'
  | 'void';

export type PropKind =
  | 'wall_apt'
  | 'wall_apt_left'
  | 'wall_apt_corner'
  | 'wall_window'
  | 'bed'
  | 'terminal'
  | 'fridge'
  | 'door_to_street'
  | 'door_to_apt'
  | 'ramen_stall'
  | 'vending'
  | 'streetlamp'
  | 'holo_sign'
  | 'wall_street';

export interface InteractableDef {
  id: string;
  label: string;
  description: string;
  actionLabel: string;
  energyDelta: number;
  creditsDelta: number;
  minutesCost: number;
  targetZone?: ZoneId;
  targetSpawn?: { x: number; y: number };
}

export interface TileCell {
  x: number;
  y: number;
  kind: TileKind;
  prop?: PropKind;
  solid: boolean;
  interactable?: InteractableDef;
}

export interface ZoneData {
  id: ZoneId;
  name: string;
  width: number;
  height: number;
  spawn: { x: number; y: number };
  cells: TileCell[][];
}

export interface GameState {
  zoneId: ZoneId;
  energy: number;
  maxEnergy: number;
  credits: number;
  day: number;
  /** Minutes elapsed since 00:00 (0..1439) */
  timeMinutes: number;
  activePrompt: InteractableDef | null;
  toast: string | null;
}

export interface GridPoint {
  x: number;
  y: number;
}
