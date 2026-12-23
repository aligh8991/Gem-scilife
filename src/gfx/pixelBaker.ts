import { Texture } from 'pixi.js';
import type { ApartmentTheme } from '../config/customization';
import type { CarKind, CharacterCustomization, DecalKind, PropKind, TileKind } from '../types';
import { bakePlayerSpriteSet, type FacingDir } from './characterBaker';
import { bakeCarStamp, bakeDecalStamp, bakePropStamp } from './propBaker';
import { bakeTileStamp } from './tileBaker';

export type { FacingDir };

export interface BakedAssets {
  tiles: Record<TileKind, Texture>;
  props: Record<PropKind, Texture>;
  emissives: Partial<Record<PropKind, Texture>>;
  cars: Record<CarKind, { tex: Texture; emissive: Texture }>;
  decals: Record<DecalKind, Texture>;
  bakePlayerSprites: (config: CharacterCustomization) => Record<FacingDir, [Texture, Texture, Texture]>;
  dispose: () => void;
}

export function bakeAllAssets(theme?: ApartmentTheme): BakedAssets {
  const tileKinds: TileKind[] = [
    'floor_apt',
    'floor_apt_rug',
    'floor_lounge',
    'floor_lab',
    'floor_street',
    'floor_crosswalk',
    'floor_sidewalk',
    'void'
  ];
  const propKinds: PropKind[] = [
    'wall_apt_top',
    'wall_apt_left',
    'wall_apt_right',
    'wall_apt_corner_tl',
    'wall_apt_corner_tr',
    'wall_window',
    'wall_street',
    'bed',
    'terminal',
    'fridge',
    'holo_table',
    'cryo_pod',
    'couch',
    'door_to_street',
    'door_to_apt',
    'door_to_lounge',
    'door_to_lab',
    'ramen_stall',
    'vending',
    'streetlamp',
    'holo_sign'
  ];
  const carKinds: CarKind[] = ['car_taxi', 'car_cyber', 'car_van'];
  const decalKinds: DecalKind[] = [
    'rug_shadow',
    'cable_strip',
    'neon_spill_cyan',
    'neon_spill_pink',
    'neon_spill_yellow',
    'puddle_ripple',
    'trash_bag',
    'flyer_scatter'
  ];

  const tiles = {} as Record<TileKind, Texture>;
  for (const k of tileKinds) {
    tiles[k] = bakeTileStamp(k, {
      floorColor: theme?.floorColor,
      rugColor: theme?.rugColor
    });
  }

  const props = {} as Record<PropKind, Texture>;
  const emissives: Partial<Record<PropKind, Texture>> = {};
  for (const k of propKinds) {
    const baked = bakePropStamp(k, {
      wallColor: theme?.wallColor,
      trimColor: theme?.trimColor
    });
    props[k] = baked.tex;
    if (baked.emissive) emissives[k] = baked.emissive;
  }

  const cars = {} as Record<CarKind, { tex: Texture; emissive: Texture }>;
  for (const k of carKinds) cars[k] = bakeCarStamp(k);

  const decals = {} as Record<DecalKind, Texture>;
  for (const k of decalKinds) decals[k] = bakeDecalStamp(k);

  const dispose = () => {
    Object.values(tiles).forEach((t) => t.destroy(true));
    Object.values(props).forEach((t) => t.destroy(true));
    Object.values(emissives).forEach((t) => t?.destroy(true));
    Object.values(cars).forEach((c) => {
      c.tex.destroy(true);
      c.emissive.destroy(true);
    });
    Object.values(decals).forEach((t) => t.destroy(true));
  };

  return {
    tiles,
    props,
    emissives,
    cars,
    decals,
    bakePlayerSprites: bakePlayerSpriteSet,
    dispose
  };
}
