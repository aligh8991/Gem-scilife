export type ZoneId = 'apartment' | 'street';

export type TileKind =
  | 'floor_apt'
  | 'floor_apt_rug'
  | 'floor_street'
  | 'floor_crosswalk'
  | 'floor_sidewalk'
  | 'void';

export type PropKind =
  | 'wall_apt_top'
  | 'wall_apt_left'
  | 'wall_apt_right'
  | 'wall_apt_corner_tl'
  | 'wall_apt_corner_tr'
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

export type CarKind = 'car_taxi' | 'car_cyber' | 'car_van';

export type DecalKind =
  | 'rug_shadow'
  | 'cable_strip'
  | 'neon_spill_cyan'
  | 'neon_spill_pink'
  | 'neon_spill_yellow'
  | 'puddle_ripple'
  | 'trash_bag'
  | 'flyer_scatter';

export interface DecalPlacement {
  kind: DecalKind;
  x: number;
  y: number;
  alpha?: number;
  scale?: number;
}

export interface CharacterCustomization {
  skinTone: string;
  hairColor: string;
  jacketColor: string;
  accentColor: string;
  visorColor: string;
  pantsColor: string;
  hairStyle: 'spikes' | 'bob' | 'mohawk';
}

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
  decals: DecalPlacement[];
}

export interface GameState {
  zoneId: ZoneId;
  energy: number;
  maxEnergy: number;
  credits: number;
  day: number;
  timeMinutes: number;
  activePrompt: InteractableDef | null;
  toast: string | null;
  customization: CharacterCustomization;
  zoom: number;
}

export interface GridPoint {
  x: number;
  y: number;
}
