import type { InventorySlot, ItemId, PlaceableFurnitureKind } from '../types';

export const ITEM_CATALOG: Record<
  ItemId,
  {
    name: string;
    energyRestore: number;
    creditValue: number;
    placeableFurniture?: PlaceableFurnitureKind;
  }
> = {
  synth_coffee: {
    name: 'Synth Coffee',
    energyRestore: 25,
    creditValue: 15
  },
  ramen_bowl: {
    name: 'Kabuki Ramen',
    energyRestore: 42,
    creditValue: 25
  },
  cyber_shard: {
    name: 'Cyber Shard',
    energyRestore: 0,
    creditValue: 90
  },
  holo_couch_kit: {
    name: 'Holo Couch',
    energyRestore: 10,
    creditValue: 60,
    placeableFurniture: 'couch'
  },
  cryo_kit: {
    name: 'Cryo Pod',
    energyRestore: 30,
    creditValue: 110,
    placeableFurniture: 'cryo_pod'
  }
};

export function createInitialInventory(): InventorySlot[] {
  return [
    { itemId: 'synth_coffee', count: 2, ...ITEM_CATALOG.synth_coffee },
    { itemId: 'ramen_bowl', count: 1, ...ITEM_CATALOG.ramen_bowl },
    { itemId: 'holo_couch_kit', count: 1, ...ITEM_CATALOG.holo_couch_kit },
    { itemId: 'cryo_kit', count: 1, ...ITEM_CATALOG.cryo_kit }
  ];
}

export function addItemToInventory(
  slots: InventorySlot[],
  itemId: ItemId,
  delta: number
): InventorySlot[] {
  const catalog = ITEM_CATALOG[itemId];
  const next = slots.map((s) => ({ ...s }));
  const existing = next.find((s) => s.itemId === itemId);

  if (existing) {
    existing.count += delta;
    return next.filter((s) => s.count > 0);
  }

  if (delta > 0) {
    next.push({ itemId, count: delta, ...catalog });
  }
  return next;
}
