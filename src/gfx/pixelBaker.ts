import { Texture } from 'pixi.js';
import type { ApartmentTheme } from '../config/customization';
import type { CharacterCustomization, DecalKind, PropKind, TileKind } from '../types';
import { bakePlayerSpriteSet, type FacingDir } from './characterBaker';
import { bakeDecalStamp, bakePropStamp } from './propBaker';
import { bakeTileStamp } from './tileBaker';

export type { FacingDir };

export interface BakedAssets {
  tiles: Record<TileKind, Texture>;
  props: Record<PropKind, Texture>;
  emissives: Partial<Record<PropKind, Texture>>;
  decals: Record<DecalKind, Texture>;
  bakePlayerSprites: (config: CharacterCustomization) => Record<FacingDir, [Texture, Texture, Texture]>;
  dispose: () => void;
}

export function bakeAllAssets(theme?: ApartmentTheme): BakedAssets {
  const tileKinds: TileKind[] = [
    'floor_apt',
    'floor_apt_rug',
    'floor_street',
    'floor_crosswalk',
    'floor_sidewalk',
    'void'
  ];
  const propKinds: PropKind[] = [
    'wall_apt',
    'wall_apt_left',
    'wall_apt_corner',
    'wall_window',
    'wall_street',
    'bed',
    'terminal',
    'fridge',
    'door_to_street',
    'door_to_apt',
    'ramen_stall',
    'vending',
    'streetlamp',
    'holo_sign'
  ];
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

  const decals = {} as Record<DecalKind, Texture>;
  for (const k of decalKinds) decals[k] = bakeDecalStamp(k);

  const dispose = () => {
    Object.values(tiles).forEach((t) => t.destroy(true));
    Object.values(props).forEach((t) => t.destroy(true));
    Object.values(emissives).forEach((t) => t?.destroy(true));
    Object.values(decals).forEach((t) => t.destroy(true));
  };

  return {
    tiles,
    props,
    emissives,
    decals,
    bakePlayerSprites: bakePlayerSpriteSet,
    dispose
  };
}
