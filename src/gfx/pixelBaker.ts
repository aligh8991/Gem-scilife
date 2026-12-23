import type { Texture } from 'pixi.js';
import type { ApartmentTheme } from '../config/customization';
import type { CarKind, CharacterCustomization, DecalKind, PropKind, TileKind } from '../types';
import { buildSpriteAtlas, type FacingDir, type SpriteAtlasManifest } from './spriteAtlas';

export type { FacingDir, SpriteAtlasManifest };

export interface BakedAssets {
  tiles: Record<TileKind, Texture>;
  props: Record<PropKind, Texture>;
  emissives: Partial<Record<PropKind, Texture>>;
  cars: Record<CarKind, { tex: Texture; emissive: Texture }>;
  decals: Record<DecalKind, Texture>;
  manifest: SpriteAtlasManifest;
  bakePlayerSprites: (config: CharacterCustomization) => Record<FacingDir, [Texture, Texture, Texture]>;
  dispose: () => void;
}

export function bakeAllAssets(theme?: ApartmentTheme): BakedAssets {
  const atlas = buildSpriteAtlas(theme);
  return {
    tiles: atlas.tiles,
    props: atlas.props,
    emissives: atlas.emissives,
    cars: atlas.cars,
    decals: atlas.decals,
    manifest: atlas.manifest,
    bakePlayerSprites: atlas.bakePlayerSprites,
    dispose: atlas.dispose
  };
}
