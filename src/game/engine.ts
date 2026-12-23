import { Application, Container, Graphics, Sprite, Texture } from 'pixi.js';
import { APARTMENT_THEMES, DEFAULT_CUSTOMIZATION, type ApartmentTheme } from '../config/customization';
import { INTERACT_RADIUS, MINUTES_PER_SECOND, PLAYER_SPEED, TILE_SIZE } from '../config/constants';
import { bakeAllAssets, type BakedAssets, type FacingDir } from '../gfx/pixelBaker';
import type {
  CarKind,
  CharacterCustomization,
  GameState,
  GridPoint,
  InteractableDef,
  PlacedFurnitureItem,
  PlaceableFurnitureKind,
  SaveSnapshot,
  ZoneData,
  ZoneId
} from '../types';
import { createApartmentZone } from '../zones/apartment';
import { createLoungeZone } from '../zones/lounge';
import { createLabZone } from '../zones/lab';
import { createStreetZone } from '../zones/street';
import { AtmosphereSystem } from './atmosphere';
import { SynthAudio } from './audio';
import { sampleDayNight } from './dayNight';
import { addItemToInventory, createInitialInventory } from './inventory';
import { distanceGrid, gridToIso, isoToGrid } from './iso';
import { findPath } from './pathfinding';
import { createInitialQuests, evaluateQuests } from './quests';
import { clearSave, readSave, writeSave } from './saveSystem';

interface StreetNpc {
  sprite: Sprite;
  sprites: Record<FacingDir, [Texture, Texture, Texture]>;
  x: number;
  y: number;
  minX: number;
  maxX: number;
  dir: 1 | -1;
  speed: number;
  animTime: number;
}

interface TrafficCar {
  kind: CarKind;
  sprite: Sprite;
  emissive: Sprite;
  x: number;
  y: number;
  dir: 1 | -1;
  speed: number;
}

function createDefaultFurniture(): PlacedFurnitureItem[] {
  return [
    {
      id: 'apt_bed',
      zoneId: 'apartment',
      x: 2,
      y: 2,
      prop: 'bed',
      interactable: {
        id: 'bed',
        label: 'CRYO BED',
        description: 'Rest & auto-save your progress.',
        actionLabel: 'SLEEP (+85 EN, +6h)',
        energyDelta: 85,
        creditsDelta: 0,
        minutesCost: 360
      }
    },
    {
      id: 'apt_fridge',
      zoneId: 'apartment',
      x: 2,
      y: 1,
      prop: 'fridge',
      interactable: {
        id: 'fridge',
        label: 'SYNTH DISPENSER',
        description: 'Grab a synth-coffee boost.',
        actionLabel: 'DRINK (+25 EN, -€$15)',
        energyDelta: 25,
        creditsDelta: -15,
        minutesCost: 20
      }
    },
    {
      id: 'apt_term',
      zoneId: 'apartment',
      x: 7,
      y: 1,
      prop: 'terminal',
      interactable: {
        id: 'terminal',
        label: 'CYBERDECK TERMINAL',
        description: 'Run a netrunner gig for Eurodollars.',
        actionLabel: 'NETRUN (+€$120, -25 EN)',
        energyDelta: -25,
        creditsDelta: 120,
        minutesCost: 120
      }
    },
    {
      id: 'lounge_couch',
      zoneId: 'lounge',
      x: 4,
      y: 3,
      prop: 'couch',
      interactable: {
        id: 'couch',
        label: 'HOLO LOUNGE COUCH',
        description: 'Unwind above the neon skyline.',
        actionLabel: 'RELAX (+20 EN, +30m)',
        energyDelta: 20,
        creditsDelta: 0,
        minutesCost: 30
      }
    },
    {
      id: 'lab_table',
      zoneId: 'lab',
      x: 4,
      y: 2,
      prop: 'holo_table',
      interactable: {
        id: 'holo_table',
        label: 'QUANTUM BENCH',
        description: 'Synthesize a Cyber Shard.',
        actionLabel: 'SYNTH (+€$85, -20 EN)',
        energyDelta: -20,
        creditsDelta: 85,
        minutesCost: 90
      }
    },
    {
      id: 'lab_cryo',
      zoneId: 'lab',
      x: 2,
      y: 2,
      prop: 'cryo_pod',
      interactable: {
        id: 'cryo_pod',
        label: 'CRYO RECOVERY POD',
        description: 'Rapid neural recharge.',
        actionLabel: 'CRYO (+55 EN, -€$30)',
        energyDelta: 55,
        creditsDelta: -30,
        minutesCost: 60
      }
    }
  ];
}

export class NeonGameEngine {
  private app!: Application;
  private assets!: BakedAssets;
  private playerSprites!: Record<FacingDir, [Texture, Texture, Texture]>;
  private apartmentTheme: ApartmentTheme = APARTMENT_THEMES[0];

  private worldContainer = new Container();
  private floorLayer = new Container();
  private decalLayer = new Container();
  private entityLayer = new Container();
  private emissiveLayer = new Container();
  private lightPoolLayer = new Graphics();
  private nightOverlay = new Graphics();

  private atmosphere = new AtmosphereSystem();
  private audio = new SynthAudio();
  private flickerSprites: Array<{ sprite: Sprite; phase: number; speed: number }> = [];
  private npcs: StreetNpc[] = [];
  private cars: TrafficCar[] = [];

  private zones: Record<ZoneId, ZoneData>;
  private currentZone: ZoneData;
  private placedFurniture: PlacedFurnitureItem[] = createDefaultFurniture();
  private playerSprite!: Sprite;
  private playerPos: GridPoint = { x: 5, y: 4 };
  private facing: FacingDir = 'se';
  private path: GridPoint[] = [];
  private joystickVec = { x: 0, y: 0 };
  private interactedIds = new Set<string>();
  private gigsCompleted = 0;
  private animTime = 0;
  private stepCooldown = 0;
  private flickerTime = 0;

  private zoom = 2;
  private activePointers = new Map<number, { x: number; y: number }>();
  private pinchStartDist = 0;
  private pinchStartZoom = 2;

  private state: GameState;
  private onStateChange: (state: GameState) => void;
  private lastUiEmit = 0;

  constructor(onStateChange: (state: GameState) => void) {
    this.onStateChange = onStateChange;
    this.zones = {
      apartment: createApartmentZone(),
      lounge: createLoungeZone(),
      lab: createLabZone(),
      street: createStreetZone()
    };
    this.currentZone = this.zones.apartment;
    this.playerPos = { ...this.currentZone.spawn };

    const saved = readSave();
    if (saved) {
      const matchedTheme = APARTMENT_THEMES.find((t) => t.id === saved.apartmentThemeId);
      if (matchedTheme) this.apartmentTheme = matchedTheme;
      this.currentZone = this.zones[saved.zoneId as ZoneId] ?? this.zones.apartment;
      this.playerPos = { ...saved.playerPos };
      this.gigsCompleted = saved.gigsCompleted ?? 0;
      this.placedFurniture =
        saved.placedFurniture && saved.placedFurniture.length > 0
          ? saved.placedFurniture
          : createDefaultFurniture();

      this.state = {
        zoneId: this.currentZone.id,
        energy: saved.energy,
        maxEnergy: saved.maxEnergy,
        credits: saved.credits,
        day: saved.day,
        timeMinutes: saved.timeMinutes,
        activePrompt: null,
        toast: 'Save restored',
        customization: { ...DEFAULT_CUSTOMIZATION, ...saved.customization },
        apartmentThemeId: this.apartmentTheme.id,
        zoom: this.zoom,
        quests: createInitialQuests(saved.completedQuestIds ?? []),
        gigsCompleted: this.gigsCompleted,
        lastSavedLabel: saved.savedAt,
        inventory: saved.inventory && saved.inventory.length > 0 ? saved.inventory : createInitialInventory(),
        selectedSlotIndex: 0,
        buildMode: false,
        pendingFurniture: 'holo_table'
      };
    } else {
      this.state = {
        zoneId: 'apartment',
        energy: 80,
        maxEnergy: 100,
        credits: 200,
        day: 1,
        timeMinutes: 20 * 60 + 30,
        activePrompt: null,
        toast: null,
        customization: { ...DEFAULT_CUSTOMIZATION },
        apartmentThemeId: this.apartmentTheme.id,
        zoom: this.zoom,
        quests: createInitialQuests(),
        gigsCompleted: 0,
        lastSavedLabel: null,
        inventory: createInitialInventory(),
        selectedSlotIndex: 0,
        buildMode: false,
        pendingFurniture: 'holo_table'
      };
    }
  }

  async init(mount: HTMLElement): Promise<void> {
    this.app = new Application();
    await this.app.init({
      background: '#090914',
      resizeTo: mount,
      antialias: false,
      resolution: Math.min(window.devicePixelRatio || 1, 2),
      autoDensity: true
    });

    mount.appendChild(this.app.canvas);
    this.assets = bakeAllAssets(this.apartmentTheme);
    this.playerSprites = this.assets.bakePlayerSprites(this.state.customization);

    this.entityLayer.sortableChildren = true;
    this.emissiveLayer.blendMode = 'add';
    this.lightPoolLayer.blendMode = 'add';
    this.worldContainer.scale.set(this.zoom);

    this.worldContainer.addChild(this.floorLayer);
    this.worldContainer.addChild(this.decalLayer);
    this.worldContainer.addChild(this.entityLayer);
    this.worldContainer.addChild(this.emissiveLayer);
    this.worldContainer.addChild(this.lightPoolLayer);

    this.app.stage.addChild(this.worldContainer);
    this.atmosphere.mount(this.worldContainer, this.app.stage);
    this.app.stage.addChild(this.nightOverlay);

    this.setupInput(mount);
    this.loadZone(this.state.zoneId, this.playerPos);
    this.emitState();

    this.app.ticker.add((ticker) => {
      this.update(ticker.deltaMS / 1000);
    });
  }

  private setupInput(mount: HTMLElement): void {
    mount.style.touchAction = 'none';

    mount.addEventListener(
      'wheel',
      (e) => {
        e.preventDefault();
        const delta = e.deltaY > 0 ? -0.25 : 0.25;
        this.setZoom(this.zoom + delta);
      },
      { passive: false }
    );

    mount.addEventListener('pointerdown', (e) => {
      this.audio.unlock();
      this.activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

      if (this.activePointers.size === 2) {
        const pts = Array.from(this.activePointers.values());
        this.pinchStartDist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
        this.pinchStartZoom = this.zoom;
        return;
      }

      if (this.activePointers.size === 1) {
        const rect = mount.getBoundingClientRect();
        const gxPx = e.clientX - rect.left;
        const gyPx = e.clientY - rect.top;
        const localX = (gxPx - this.worldContainer.x) / this.zoom;
        const localY = (gyPx - this.worldContainer.y) / this.zoom;
        const gp = isoToGrid(localX, localY);
        const tx = Math.floor(gp.x);
        const ty = Math.floor(gp.y);

        if (tx < 0 || ty < 0 || tx >= this.currentZone.width || ty >= this.currentZone.height) {
          return;
        }

        if (this.state.buildMode && this.currentZone.id !== 'street') {
          this.placeFurnitureAt(tx, ty);
          return;
        }

        const cell = this.currentZone.cells[ty][tx];
        if (cell.interactable && distanceGrid(this.playerPos.x, this.playerPos.y, tx, ty) <= INTERACT_RADIUS + 0.8) {
          this.performInteraction(cell.interactable);
          return;
        }

        if (!cell.solid) {
          this.path = findPath(this.currentZone, this.playerPos, { x: tx, y: ty });
        }
      }
    });

    mount.addEventListener('pointermove', (e) => {
      if (!this.activePointers.has(e.pointerId)) return;
      this.activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

      if (this.activePointers.size === 2 && this.pinchStartDist > 0) {
        const pts = Array.from(this.activePointers.values());
        const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
        this.setZoom(this.pinchStartZoom * (dist / this.pinchStartDist));
      }
    });

    const releasePointer = (e: PointerEvent) => {
      this.activePointers.delete(e.pointerId);
      if (this.activePointers.size < 2) {
        this.pinchStartDist = 0;
      }
    };
    mount.addEventListener('pointerup', releasePointer);
    mount.addEventListener('pointercancel', releasePointer);
  }

  public toggleBuildMode(): void {
    if (this.currentZone.id === 'street') {
      this.showToast('Build mode only works indoors');
      return;
    }
    this.state.buildMode = !this.state.buildMode;
    this.showToast(this.state.buildMode ? 'Build Mode ON — tap floor to place' : 'Build Mode OFF');
    this.emitState();
  }

  public selectFurniture(prop: PlaceableFurnitureKind): void {
    this.state.pendingFurniture = prop;
    this.state.buildMode = true;
    this.showToast(`Selected ${prop.replace('_', ' ')}`);
    this.emitState();
  }

  public useInventorySlot(index: number): void {
    const slot = this.state.inventory[index];
    if (!slot) return;
    this.state.selectedSlotIndex = index;

    if (slot.placeableFurniture) {
      this.selectFurniture(slot.placeableFurniture);
      return;
    }

    this.state.energy = Math.max(0, Math.min(this.state.maxEnergy, this.state.energy + slot.energyRestore));
    this.state.credits += slot.energyRestore === 0 ? slot.creditValue : 0;
    this.state.inventory = addItemToInventory(this.state.inventory, slot.itemId, -1);
    this.audio.playInteract();
    this.showToast(`Used ${slot.name}`);
    this.emitState();
  }

  private placeFurnitureAt(tx: number, ty: number): void {
    const prop = this.state.pendingFurniture ?? 'holo_table';
    if (tx <= 0 || ty <= 0 || tx >= this.currentZone.width - 1 || ty >= this.currentZone.height - 1) {
      this.showToast('Cannot place on walls');
      return;
    }
    const cell = this.currentZone.cells[ty][tx];
    if (cell.solid || cell.prop) {
      this.showToast('Tile occupied');
      return;
    }

    const cost = prop === 'cryo_pod' ? 75 : prop === 'bed' ? 60 : 35;
    if (this.state.credits < cost) {
      this.showToast(`Need €$${cost}`);
      return;
    }

    this.state.credits -= cost;
    this.placedFurniture.push({
      id: `custom_${Date.now()}_${tx}_${ty}`,
      zoneId: this.currentZone.id as 'apartment' | 'lounge' | 'lab',
      x: tx,
      y: ty,
      prop,
      interactable: {
        id: `custom_${prop}`,
        label: prop.replace('_', ' ').toUpperCase(),
        description: 'Custom sci-fi home furniture.',
        actionLabel: prop === 'bed' || prop === 'cryo_pod' ? 'REST (+40 EN)' : 'INSPECT (+10 EN)',
        energyDelta: prop === 'bed' || prop === 'cryo_pod' ? 40 : 10,
        creditsDelta: 0,
        minutesCost: 30
      }
    });

    this.audio.playInteract();
    this.showToast(`Placed ${prop.replace('_', ' ')}`);
    this.loadZone(this.currentZone.id, this.playerPos);
    this.emitState();
  }

  public saveGame(): void {
    const label = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const snapshot: SaveSnapshot = {
      version: 2,
      savedAt: label,
      zoneId: this.currentZone.id,
      playerPos: { ...this.playerPos },
      energy: this.state.energy,
      maxEnergy: this.state.maxEnergy,
      credits: this.state.credits,
      day: this.state.day,
      timeMinutes: this.state.timeMinutes,
      apartmentThemeId: this.apartmentTheme.id,
      customization: { ...this.state.customization },
      completedQuestIds: this.state.quests.filter((q) => q.completed).map((q) => q.id),
      gigsCompleted: this.gigsCompleted,
      inventory: this.state.inventory,
      placedFurniture: this.placedFurniture
    };

    const ok = writeSave(snapshot);
    this.state.lastSavedLabel = ok ? label : this.state.lastSavedLabel;
    this.audio.playInteract();
    this.showToast(ok ? `Saved (${label})` : 'Save failed');
    this.emitState();
  }

  public loadGame(): void {
    const saved = readSave();
    if (!saved) {
      this.showToast('No saved game found');
      return;
    }

    const matchedTheme = APARTMENT_THEMES.find((t) => t.id === saved.apartmentThemeId) ?? APARTMENT_THEMES[0];
    this.apartmentTheme = matchedTheme;
    this.assets.dispose();
    this.assets = bakeAllAssets(this.apartmentTheme);

    this.state.customization = { ...DEFAULT_CUSTOMIZATION, ...saved.customization };
    this.playerSprites = this.assets.bakePlayerSprites(this.state.customization);

    this.state.energy = saved.energy;
    this.state.maxEnergy = saved.maxEnergy;
    this.state.credits = saved.credits;
    this.state.day = saved.day;
    this.state.timeMinutes = saved.timeMinutes;
    this.state.apartmentThemeId = matchedTheme.id;
    this.gigsCompleted = saved.gigsCompleted ?? 0;
    this.state.gigsCompleted = this.gigsCompleted;
    this.state.quests = createInitialQuests(saved.completedQuestIds ?? []);
    this.state.inventory = saved.inventory && saved.inventory.length > 0 ? saved.inventory : createInitialInventory();
    this.placedFurniture =
      saved.placedFurniture && saved.placedFurniture.length > 0
        ? saved.placedFurniture
        : createDefaultFurniture();
    this.state.lastSavedLabel = saved.savedAt;

    this.loadZone(saved.zoneId, saved.playerPos);
    this.audio.playDoor();
    this.showToast('Save loaded');
    this.emitState();
  }

  public resetGame(): void {
    clearSave();
    this.apartmentTheme = APARTMENT_THEMES[0];
    this.assets.dispose();
    this.assets = bakeAllAssets(this.apartmentTheme);

    this.interactedIds.clear();
    this.gigsCompleted = 0;
    this.placedFurniture = createDefaultFurniture();
    this.state.customization = { ...DEFAULT_CUSTOMIZATION };
    this.playerSprites = this.assets.bakePlayerSprites(this.state.customization);

    this.state.energy = 80;
    this.state.maxEnergy = 100;
    this.state.credits = 200;
    this.state.day = 1;
    this.state.timeMinutes = 20 * 60 + 30;
    this.state.apartmentThemeId = this.apartmentTheme.id;
    this.state.quests = createInitialQuests();
    this.state.inventory = createInitialInventory();
    this.state.gigsCompleted = 0;
    this.state.lastSavedLabel = null;

    this.loadZone('apartment', { x: 5, y: 4 });
    this.showToast('New run started');
    this.emitState();
  }

  public setZoom(next: number): void {
    this.zoom = Math.max(1.25, Math.min(3.5, Number(next.toFixed(2))));
    this.worldContainer.scale.set(this.zoom);
    this.state.zoom = this.zoom;
    this.emitState();
  }

  public getApartmentThemeId(): string {
    return this.apartmentTheme.id;
  }

  public setApartmentTheme(theme: ApartmentTheme): void {
    this.apartmentTheme = theme;
    this.state.apartmentThemeId = theme.id;
    this.assets.dispose();
    this.assets = bakeAllAssets(this.apartmentTheme);
    this.loadZone(this.state.zoneId, this.playerPos);
    this.showToast(`Theme: ${theme.label}`);
    this.emitState();
  }

  public toggleMute(): boolean {
    this.audio.unlock();
    return this.audio.toggleMute();
  }

  public setCustomization(partial: Partial<CharacterCustomization>): void {
    this.state.customization = { ...this.state.customization, ...partial };
    this.playerSprites = this.assets.bakePlayerSprites(this.state.customization);
    if (this.playerSprite) {
      this.playerSprite.texture = this.playerSprites[this.facing][0];
    }
    this.emitState();
  }

  public setJoystick(x: number, y: number): void {
    this.audio.unlock();
    this.joystickVec.x = x;
    this.joystickVec.y = y;
    if (Math.hypot(x, y) > 0.15) {
      this.path = [];
    }
  }

  public triggerInteract(): void {
    this.audio.unlock();
    if (this.state.activePrompt) {
      this.performInteraction(this.state.activePrompt);
    }
  }

  private refreshQuests(): void {
    const { quests, newlyCompleted } = evaluateQuests(this.state.quests, {
      zoneId: this.currentZone.id,
      credits: this.state.credits,
      energy: this.state.energy,
      gigsCompleted: this.gigsCompleted,
      interactedIds: this.interactedIds
    });

    if (newlyCompleted.length > 0) {
      this.state.quests = quests;
      const bonus = newlyCompleted.reduce((sum: number, q) => sum + q.rewardCredits, 0);
      this.state.credits += bonus;
      this.audio.playInteract();
      this.showToast(`Contract complete! +€$${bonus}`);
    }
  }

  private performInteraction(def: InteractableDef): void {
    if (def.creditsDelta < 0 && this.state.credits + def.creditsDelta < 0) {
      this.showToast('Not enough Eurodollars (€$)');
      return;
    }

    this.interactedIds.add(def.id);
    if (def.id === 'terminal') {
      this.gigsCompleted += 1;
      this.state.gigsCompleted = this.gigsCompleted;
      this.state.inventory = addItemToInventory(this.state.inventory, 'cyber_shard', 1);
    } else if (def.id === 'fridge') {
      this.state.inventory = addItemToInventory(this.state.inventory, 'synth_coffee', 1);
    } else if (def.id === 'ramen_stall') {
      this.state.inventory = addItemToInventory(this.state.inventory, 'ramen_bowl', 1);
    }

    this.state.credits += def.creditsDelta;
    this.state.energy = Math.max(0, Math.min(this.state.maxEnergy, this.state.energy + def.energyDelta));
    this.advanceTime(def.minutesCost);

    if (def.targetZone && def.targetSpawn) {
      this.audio.playDoor();
      this.loadZone(def.targetZone, def.targetSpawn);
      this.showToast(`Entered ${this.currentZone.name}`);
    } else {
      this.audio.playInteract();
      this.showToast(`${def.label}: Done`);
      if (def.id === 'bed') {
        this.saveGame();
      }
    }

    this.refreshQuests();
    this.emitState();
  }

  private showToast(msg: string): void {
    this.state.toast = msg;
    this.emitState();
    window.setTimeout(() => {
      if (this.state.toast === msg) {
        this.state.toast = null;
        this.emitState();
      }
    }, 2400);
  }

  private advanceTime(minutes: number): void {
    this.state.timeMinutes += minutes;
    if (this.state.timeMinutes >= 1440) {
      this.state.day += Math.floor(this.state.timeMinutes / 1440);
      this.state.timeMinutes %= 1440;
    }
  }

  private spawnStreetNpcsAndCars(): void {
    this.npcs = [];
    this.cars = [];
    if (this.currentZone.id !== 'street') return;

    const npcConfigs: Array<{ config: CharacterCustomization; y: number; minX: number; maxX: number; speed: number }> = [
      {
        config: {
          skinTone: '#d9a482',
          hairColor: '#ff2a85',
          jacketColor: '#29f0ff',
          accentColor: '#f7df38',
          visorColor: '#ff2a85',
          pantsColor: '#1f263d',
          hairStyle: 'bob'
        },
        y: 2.35,
        minX: 2.5,
        maxX: 9.2,
        speed: 1.0
      },
      {
        config: {
          skinTone: '#8f5f42',
          hairColor: '#f7df38',
          jacketColor: '#9b5de5',
          accentColor: '#29f0ff',
          visorColor: '#4dff79',
          pantsColor: '#1c2236',
          hairStyle: 'mohawk'
        },
        y: 2.65,
        minX: 3.0,
        maxX: 9.5,
        speed: 1.25
      }
    ];

    for (const p of npcConfigs) {
      const sprites = this.assets.bakePlayerSprites(p.config);
      const sprite = new Sprite(sprites.se[0]);
      sprite.anchor.set(0.5, 0.9);
      this.entityLayer.addChild(sprite);
      this.npcs.push({
        sprite,
        sprites,
        x: p.minX + Math.random() * (p.maxX - p.minX),
        y: p.y,
        minX: p.minX,
        maxX: p.maxX,
        dir: Math.random() > 0.5 ? 1 : -1,
        speed: p.speed,
        animTime: Math.random() * 10
      });
    }

    const carSpecs: Array<{ kind: CarKind; y: number; dir: 1 | -1; speed: number; startX: number }> = [
      { kind: 'car_taxi', y: 4.3, dir: 1, speed: 2.8, startX: 1.5 },
      { kind: 'car_cyber', y: 7.4, dir: -1, speed: 3.5, startX: 8.5 }
    ];

    for (const c of carSpecs) {
      const baked = this.assets.cars[c.kind];
      const sprite = new Sprite(baked.tex);
      sprite.anchor.set(0.5, 0.65);
      sprite.scale.x = c.dir;
      this.entityLayer.addChild(sprite);

      const emissive = new Sprite(baked.emissive);
      emissive.anchor.set(0.5, 0.65);
      emissive.scale.x = c.dir;
      this.emissiveLayer.addChild(emissive);

      this.cars.push({
        kind: c.kind,
        sprite,
        emissive,
        x: c.startX,
        y: c.y,
        dir: c.dir,
        speed: c.speed
      });
    }
  }

  private applyZoneFurniture(): void {
    for (let y = 0; y < this.currentZone.height; y++) {
      for (let x = 0; x < this.currentZone.width; x++) {
        const cell = this.currentZone.cells[y][x];
        const isWallOrDoor =
          cell.prop?.startsWith('wall_') || cell.prop?.startsWith('door_');
        if (!isWallOrDoor) {
          cell.prop = undefined;
          cell.solid = false;
          cell.interactable = undefined;
        }
      }
    }

    for (const item of this.placedFurniture) {
      if (item.zoneId !== this.currentZone.id) continue;
      if (item.y < 0 || item.x < 0 || item.y >= this.currentZone.height || item.x >= this.currentZone.width) continue;
      const cell = this.currentZone.cells[item.y][item.x];
      cell.prop = item.prop;
      cell.solid = true;
      cell.interactable = item.interactable;
    }
  }

  private loadZone(id: ZoneId, spawn: GridPoint): void {
    this.currentZone = this.zones[id];
    this.state.zoneId = id;
    if (id === 'street') this.state.buildMode = false;

    this.applyZoneFurniture();
    this.playerPos = { ...spawn };
    this.path = [];
    this.flickerSprites = [];

    this.floorLayer.removeChildren();
    this.decalLayer.removeChildren();
    this.entityLayer.removeChildren();
    this.emissiveLayer.removeChildren();

    for (let y = 0; y < this.currentZone.height; y++) {
      for (let x = 0; x < this.currentZone.width; x++) {
        const cell = this.currentZone.cells[y][x];
        const pos = gridToIso(x, y);

        const tileSprite = new Sprite(this.assets.tiles[cell.kind]);
        tileSprite.anchor.set(0, 0);
        tileSprite.position.set(pos.x, pos.y);
        this.floorLayer.addChild(tileSprite);

        if (cell.prop) {
          const propSprite = new Sprite(this.assets.props[cell.prop]);
          propSprite.anchor.set(0.5, 0.91);
          propSprite.position.set(pos.x + TILE_SIZE / 2, pos.y + TILE_SIZE);
          propSprite.zIndex = y + 0.4;
          this.entityLayer.addChild(propSprite);

          const emTex = this.assets.emissives[cell.prop];
          if (emTex) {
            const emSprite = new Sprite(emTex);
            emSprite.anchor.set(0.5, 0.91);
            emSprite.position.set(pos.x + TILE_SIZE / 2, pos.y + TILE_SIZE);
            this.emissiveLayer.addChild(emSprite);

            if (cell.prop === 'holo_sign' || cell.prop === 'wall_street' || cell.prop === 'vending') {
              this.flickerSprites.push({
                sprite: emSprite,
                phase: Math.random() * Math.PI * 2,
                speed: 2.5 + Math.random() * 4
              });
            }
          }
        }
      }
    }

    for (const d of this.currentZone.decals) {
      const pos = gridToIso(d.x, d.y);
      const sprite = new Sprite(this.assets.decals[d.kind]);
      sprite.anchor.set(0.5, 0.5);
      sprite.position.set(pos.x + TILE_SIZE / 2, pos.y + TILE_SIZE / 2);
      sprite.alpha = d.alpha ?? 0.8;
      if (d.scale) sprite.scale.set(d.scale);
      this.decalLayer.addChild(sprite);
    }

    this.spawnStreetNpcsAndCars();

    this.playerSprite = new Sprite(this.playerSprites[this.facing][0]);
    this.playerSprite.anchor.set(0.5, 0.9);
    this.entityLayer.addChild(this.playerSprite);
    this.syncPlayerSprite();
    this.refreshQuests();
  }

  private canStand(x: number, y: number): boolean {
    const gx = Math.round(x);
    const gy = Math.round(y);
    if (gx < 0 || gy < 0 || gx >= this.currentZone.width || gy >= this.currentZone.height) {
      return false;
    }
    return !this.currentZone.cells[gy][gx].solid;
  }

  private updateFacing(dx: number, dy: number): void {
    if (Math.hypot(dx, dy) < 0.01) return;
    if (Math.abs(dy) > Math.abs(dx)) {
      this.facing = dy < 0 ? 'ne' : 'se';
    } else {
      this.facing = dx >= 0 ? 'se' : 'sw';
    }
  }

  private updateNpcsAndCars(dt: number): void {
    for (const npc of this.npcs) {
      npc.x += npc.dir * npc.speed * dt;
      if (npc.x >= npc.maxX) {
        npc.x = npc.maxX;
        npc.dir = -1;
      } else if (npc.x <= npc.minX) {
        npc.x = npc.minX;
        npc.dir = 1;
      }
      npc.animTime += dt * 5.5;
      const facing: FacingDir = npc.dir > 0 ? 'se' : 'sw';
      const frameIdx = Math.floor(npc.animTime) % 2 === 0 ? 1 : 2;
      npc.sprite.texture = npc.sprites[facing][frameIdx];
      const pos = gridToIso(npc.x, npc.y);
      npc.sprite.position.set(Math.round(pos.x + TILE_SIZE / 2), Math.round(pos.y + TILE_SIZE / 2));
      npc.sprite.zIndex = npc.y + 0.5;
    }

    for (const car of this.cars) {
      car.x += car.dir * car.speed * dt;
      if (car.dir > 0 && car.x > this.currentZone.width + 1.5) car.x = -1.5;
      if (car.dir < 0 && car.x < -1.5) car.x = this.currentZone.width + 1.5;

      const pos = gridToIso(car.x, car.y);
      const px = Math.round(pos.x + TILE_SIZE / 2);
      const py = Math.round(pos.y + TILE_SIZE / 2);
      car.sprite.position.set(px, py);
      car.sprite.zIndex = car.y + 0.48;
      car.emissive.position.set(px, py);
    }
  }

  private update(dt: number): void {
    this.advanceTime(dt * MINUTES_PER_SECOND);
    this.atmosphere.resize(this.app.screen.width, this.app.screen.height);

    const moveVec = this.joystickVec;

    let moving = false;
    if (Math.hypot(moveVec.x, moveVec.y) > 0.12) {
      this.path = [];
      const stepX = moveVec.x * PLAYER_SPEED * dt;
      const stepY = moveVec.y * PLAYER_SPEED * dt;

      if (this.canStand(this.playerPos.x + stepX, this.playerPos.y)) this.playerPos.x += stepX;
      if (this.canStand(this.playerPos.x, this.playerPos.y + stepY)) this.playerPos.y += stepY;
      this.updateFacing(stepX, stepY);
      moving = true;
    } else if (this.path.length > 0) {
      const target = this.path[0];
      const dx = target.x - this.playerPos.x;
      const dy = target.y - this.playerPos.y;
      const dist = Math.hypot(dx, dy);
      if (dist <= PLAYER_SPEED * dt) {
        this.playerPos.x = target.x;
        this.playerPos.y = target.y;
        this.path.shift();
      } else {
        this.playerPos.x += (dx / dist) * PLAYER_SPEED * dt;
        this.playerPos.y += (dy / dist) * PLAYER_SPEED * dt;
      }
      this.updateFacing(dx, dy);
      moving = true;
    }

    const frames = this.playerSprites[this.facing];
    if (moving) {
      this.animTime += dt * 8;
      const frameIdx = Math.floor(this.animTime) % 2 === 0 ? 1 : 2;
      this.playerSprite.texture = frames[frameIdx];
      this.stepCooldown -= dt;
      if (this.stepCooldown <= 0) {
        this.audio.playStep();
        this.stepCooldown = 0.28;
      }
    } else {
      this.playerSprite.texture = frames[0];
      this.stepCooldown = 0.05;
    }

    this.updateNpcsAndCars(dt);
    this.syncPlayerSprite();
    this.updateCamera();
    this.updateLighting(dt);
    this.updateActivePrompt();

    if (performance.now() - this.lastUiEmit > 250) {
      this.emitState();
    }
  }

  private syncPlayerSprite(): void {
    const pos = gridToIso(this.playerPos.x, this.playerPos.y);
    this.playerSprite.position.set(Math.round(pos.x + TILE_SIZE / 2), Math.round(pos.y + TILE_SIZE / 2));
    this.playerSprite.zIndex = this.playerPos.y + 0.55;
  }

  private updateCamera(): void {
    const pos = gridToIso(this.playerPos.x, this.playerPos.y);
    const targetX = this.app.screen.width / 2 - (pos.x + TILE_SIZE / 2) * this.zoom;
    const targetY = this.app.screen.height / 2 - (pos.y + TILE_SIZE / 2) * this.zoom;
    this.worldContainer.x += (targetX - this.worldContainer.x) * 0.14;
    this.worldContainer.y += (targetY - this.worldContainer.y) * 0.14;
    this.worldContainer.x = Math.round(this.worldContainer.x);
    this.worldContainer.y = Math.round(this.worldContainer.y);
  }

  private updateLighting(dt: number): void {
    const sample = sampleDayNight(this.state.timeMinutes);
    this.worldContainer.tint = sample.tintHex;

    const isNight = sample.phaseLabel === 'NIGHT';
    const isDusk = sample.phaseLabel === 'DUSK';
    this.emissiveLayer.alpha = isNight ? 0.98 : isDusk ? 0.68 : 0.25;

    // True multi-ring radial light pools around player visor, doors, lamps, and sci-fi furniture
    this.lightPoolLayer.clear();
    const poolAlphaBase = isNight ? 0.24 : isDusk ? 0.14 : 0.05;

    const drawPool = (gx: number, gy: number, color: number, radius: number) => {
      const px = gx * TILE_SIZE + TILE_SIZE / 2;
      const py = gy * TILE_SIZE + TILE_SIZE / 2;
      this.lightPoolLayer.circle(px, py, radius);
      this.lightPoolLayer.fill({ color, alpha: poolAlphaBase * 0.45 });
      this.lightPoolLayer.circle(px, py, radius * 0.55);
      this.lightPoolLayer.fill({ color, alpha: poolAlphaBase });
    };

    drawPool(this.playerPos.x, this.playerPos.y, 0x29f0ff, 56);
    for (let y = 0; y < this.currentZone.height; y++) {
      for (let x = 0; x < this.currentZone.width; x++) {
        const prop = this.currentZone.cells[y][x].prop;
        if (prop === 'streetlamp') drawPool(x, y, 0xf7df38, 92);
        else if (prop === 'holo_sign' || prop === 'ramen_stall') drawPool(x, y, 0xff2a85, 84);
        else if (prop === 'cryo_pod' || prop === 'terminal') drawPool(x, y, 0x29f0ff, 64);
      }
    }

    const rainIntensity = isNight ? 1 : isDusk ? 0.5 : 0;
    this.atmosphere.update(dt, this.currentZone.id, rainIntensity);
    this.audio.setRainAmbience(this.currentZone.id === 'street' ? rainIntensity : 0);

    this.flickerTime += dt;
    for (const f of this.flickerSprites) {
      const wave = Math.sin(this.flickerTime * f.speed + f.phase);
      const glitch = Math.sin(this.flickerTime * 27 + f.phase * 3) > 0.96 ? 0.45 : 1;
      f.sprite.alpha = (0.78 + wave * 0.16) * glitch;
    }

    this.nightOverlay.clear();
    this.nightOverlay.rect(0, 0, this.app.screen.width, this.app.screen.height);
    this.nightOverlay.fill({ color: sample.overlayColor, alpha: sample.overlayAlpha * 0.78 });
  }

  private updateActivePrompt(): void {
    let best: InteractableDef | null = null;
    let bestDist = INTERACT_RADIUS;

    for (let y = 0; y < this.currentZone.height; y++) {
      for (let x = 0; x < this.currentZone.width; x++) {
        const inter = this.currentZone.cells[y][x].interactable;
        if (!inter) continue;
        const d = distanceGrid(this.playerPos.x, this.playerPos.y, x, y);
        if (d < bestDist) {
          bestDist = d;
          best = inter;
        }
      }
    }

    if (this.state.activePrompt?.id !== best?.id) {
      this.state.activePrompt = best;
      this.emitState();
    }
  }

  private emitState(): void {
    this.lastUiEmit = performance.now();
    this.onStateChange({ ...this.state });
  }
}
