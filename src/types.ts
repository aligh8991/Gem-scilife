export type ZoneId = 'apartment' | 'lounge' | 'lab' | 'street';

export type TileKind =
  | 'floor_apt'
  | 'floor_apt_rug'
  | 'floor_lounge'
  | 'floor_lab'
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
  | 'holo_table'
  | 'cryo_pod'
  | 'couch'
  | 'door_to_street'
  | 'door_to_apt'
  | 'door_to_lounge'
  | 'door_to_lab'
  | 'ramen_stall'
  | 'vending'
  | 'streetlamp'
  | 'holo_sign'
  | 'wall_street';

export type PlaceableFurnitureKind = 'bed' | 'terminal' | 'fridge' | 'holo_table' | 'cryo_pod' | 'couch';

export type ItemId = 'synth_coffee' | 'ramen_bowl' | 'cyber_shard' | 'holo_couch_kit' | 'cryo_kit';

export interface InventorySlot {
  itemId: ItemId;
  name: string;
  count: number;
  energyRestore: number;
  creditValue: number;
  placeableFurniture?: PlaceableFurnitureKind;
}

export interface PlacedFurnitureItem {
  id: string;
  zoneId: 'apartment' | 'lounge' | 'lab';
  x: number;
  y: number;
  prop: PlaceableFurnitureKind;
  interactable?: InteractableDef;
}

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

export interface QuestObjective {
  id: string;
  title: string;
  rewardCredits: number;
  completed: boolean;
}

export interface SaveSnapshot {
  version: number;
  savedAt: string;
  zoneId: ZoneId;
  playerPos: { x: number; y: number };
  energy: number;
  maxEnergy: number;
  credits: number;
  day: number;
  timeMinutes: number;
  apartmentThemeId: string;
  customization: CharacterCustomization;
  completedQuestIds: string[];
  gigsCompleted: number;
  inventory: InventorySlot[];
  placedFurniture: PlacedFurnitureItem[];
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
  apartmentThemeId: string;
  zoom: number;
  quests: QuestObjective[];
  gigsCompleted: number;
  lastSavedLabel: string | null;
  inventory: InventorySlot[];
  selectedSlotIndex: number;
  buildMode: boolean;
  pendingFurniture: PlaceableFurnitureKind | null;
}

export interface GridPoint {
  x: number;
  y: number;
}
