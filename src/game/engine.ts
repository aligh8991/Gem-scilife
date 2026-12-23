import { Application, Container, Graphics, Sprite, Texture } from 'pixi.js';
import { DEFAULT_CUSTOMIZATION } from '../config/customization';
import { INTERACT_RADIUS, MINUTES_PER_SECOND, PLAYER_SPEED, TILE_H } from '../config/constants';
import { bakeAllAssets, type BakedAssets, type FacingDir } from '../gfx/pixelBaker';
import type { CharacterCustomization, GameState, GridPoint, InteractableDef, ZoneData, ZoneId } from '../types';
import { createApartmentZone } from '../zones/apartment';
import { createStreetZone } from '../zones/street';
import { sampleDayNight } from './dayNight';
import { distanceGrid, gridToIso, isoToGrid } from './iso';
import { findPath } from './pathfinding';

export class NeonGameEngine {
  private app!: Application;
  private assets!: BakedAssets;
  private playerSprites!: Record<FacingDir, [Texture, Texture, Texture]>;

  private worldContainer = new Container();
  private floorLayer = new Container();
  private decalLayer = new Container();
  private entityLayer = new Container();
  private emissiveLayer = new Container();
  private nightOverlay = new Graphics();

  private zones: Record<ZoneId, ZoneData>;
  private currentZone: ZoneData;
  private playerSprite!: Sprite;
  private playerPos: GridPoint = { x: 3, y: 4 };
  private facing: FacingDir = 'se';
  private path: GridPoint[] = [];
  private joystickVec = { x: 0, y: 0 };
  private animTime = 0;

  private state: GameState;
  private onStateChange: (state: GameState) => void;
  private lastUiEmit = 0;

  constructor(onStateChange: (state: GameState) => void) {
    this.onStateChange = onStateChange;
    this.zones = {
      apartment: createApartmentZone(),
      street: createStreetZone()
    };
    this.currentZone = this.zones.apartment;
    this.playerPos = { ...this.currentZone.spawn };

    this.state = {
      zoneId: 'apartment',
      energy: 80,
      maxEnergy: 100,
      credits: 200,
      day: 1,
      timeMinutes: 20 * 60 + 30,
      activePrompt: null,
      toast: null,
      customization: { ...DEFAULT_CUSTOMIZATION }
    };
  }

  async init(mount: HTMLElement): Promise<void> {
    this.app = new Application();
    await this.app.init({
      background: '#070811',
      resizeTo: mount,
      antialias: false,
      resolution: Math.min(window.devicePixelRatio || 1, 2),
      autoDensity: true
    });

    mount.appendChild(this.app.canvas);
    this.assets = bakeAllAssets();
    this.playerSprites = this.assets.bakePlayerSprites(this.state.customization);

    this.entityLayer.sortableChildren = true;
    this.emissiveLayer.blendMode = 'add';

    this.worldContainer.addChild(this.floorLayer);
    this.worldContainer.addChild(this.decalLayer);
    this.worldContainer.addChild(this.entityLayer);
    this.worldContainer.addChild(this.emissiveLayer);

    this.app.stage.addChild(this.worldContainer);
    this.app.stage.addChild(this.nightOverlay);

    this.app.stage.eventMode = 'static';
    this.app.stage.hitArea = this.app.screen;
    this.app.stage.on('pointerdown', (e) => {
      const localX = e.global.x - this.worldContainer.x;
      const localY = e.global.y - this.worldContainer.y;
      const gp = isoToGrid(localX, localY);
      const tx = Math.round(gp.x);
      const ty = Math.round(gp.y);

      if (tx < 0 || ty < 0 || tx >= this.currentZone.width || ty >= this.currentZone.height) {
        return;
      }

      const cell = this.currentZone.cells[ty][tx];
      if (cell.interactable && distanceGrid(this.playerPos.x, this.playerPos.y, tx, ty) <= INTERACT_RADIUS + 0.6) {
        this.performInteraction(cell.interactable);
        return;
      }

      if (!cell.solid) {
        this.path = findPath(this.currentZone, this.playerPos, { x: tx, y: ty });
      }
    });

    this.loadZone(this.state.zoneId, this.playerPos);
    this.emitState();

    this.app.ticker.add((ticker) => {
      this.update(ticker.deltaMS / 1000);
    });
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
    this.joystickVec.x = x;
    this.joystickVec.y = y;
    if (Math.hypot(x, y) > 0.15) {
      this.path = [];
    }
  }

  public triggerInteract(): void {
    if (this.state.activePrompt) {
      this.performInteraction(this.state.activePrompt);
    }
  }

  private performInteraction(def: InteractableDef): void {
    if (def.creditsDelta < 0 && this.state.credits + def.creditsDelta < 0) {
      this.showToast('Not enough Eurodollars (€$)');
      return;
    }

    this.state.credits += def.creditsDelta;
    this.state.energy = Math.max(0, Math.min(this.state.maxEnergy, this.state.energy + def.energyDelta));
    this.advanceTime(def.minutesCost);

    if (def.targetZone && def.targetSpawn) {
      this.loadZone(def.targetZone, def.targetSpawn);
      this.showToast(`Entered ${this.currentZone.name}`);
    } else {
      this.showToast(`${def.label}: Done`);
    }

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
    }, 2200);
  }

  private advanceTime(minutes: number): void {
    this.state.timeMinutes += minutes;
    if (this.state.timeMinutes >= 1440) {
      this.state.day += Math.floor(this.state.timeMinutes / 1440);
      this.state.timeMinutes %= 1440;
    }
  }

  private loadZone(id: ZoneId, spawn: GridPoint): void {
    this.currentZone = this.zones[id];
    this.state.zoneId = id;
    this.playerPos = { ...spawn };
    this.path = [];

    this.floorLayer.removeChildren();
    this.decalLayer.removeChildren();
    this.entityLayer.removeChildren();
    this.emissiveLayer.removeChildren();

    for (let y = 0; y < this.currentZone.height; y++) {
      for (let x = 0; x < this.currentZone.width; x++) {
        const cell = this.currentZone.cells[y][x];
        const iso = gridToIso(x, y);

        const tileSprite = new Sprite(this.assets.tiles[cell.kind]);
        tileSprite.anchor.set(0.5, 0);
        tileSprite.position.set(iso.x, iso.y);
        this.floorLayer.addChild(tileSprite);

        if (cell.prop) {
          const propSprite = new Sprite(this.assets.props[cell.prop]);
          propSprite.anchor.set(0.5, 1);
          propSprite.position.set(iso.x, iso.y + TILE_H + 10);
          propSprite.zIndex = x + y + 0.2;
          this.entityLayer.addChild(propSprite);

          const emTex = this.assets.emissives[cell.prop];
          if (emTex) {
            const emSprite = new Sprite(emTex);
            emSprite.anchor.set(0.5, 1);
            emSprite.position.set(iso.x, iso.y + TILE_H + 10);
            this.emissiveLayer.addChild(emSprite);
          }
        }
      }
    }

    // Ground-level micro-clutter & neon spills independent of 1-tile collision blocks
    for (const d of this.currentZone.decals) {
      const iso = gridToIso(d.x, d.y);
      const sprite = new Sprite(this.assets.decals[d.kind]);
      sprite.anchor.set(0.5, 0.5);
      sprite.position.set(iso.x, iso.y + TILE_H / 2);
      sprite.alpha = d.alpha ?? 0.8;
      if (d.scale) sprite.scale.set(d.scale);
      this.decalLayer.addChild(sprite);
    }

    this.playerSprite = new Sprite(this.playerSprites[this.facing][0]);
    this.playerSprite.anchor.set(0.5, 0.9);
    this.entityLayer.addChild(this.playerSprite);
    this.syncPlayerSprite();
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
    if (Math.abs(dx) >= Math.abs(dy)) {
      this.facing = dx >= 0 ? 'se' : 'nw';
    } else {
      this.facing = dy >= 0 ? 'sw' : 'ne';
    }
  }

  private update(dt: number): void {
    this.advanceTime(dt * MINUTES_PER_SECOND);

    let moving = false;
    const jMag = Math.hypot(this.joystickVec.x, this.joystickVec.y);
    if (jMag > 0.12) {
      const sx = this.joystickVec.x;
      const sy = this.joystickVec.y;
      const isoDx = sx + sy;
      const isoDy = sy - sx;
      const len = Math.hypot(isoDx, isoDy) || 1;
      const stepX = (isoDx / len) * PLAYER_SPEED * dt;
      const stepY = (isoDy / len) * PLAYER_SPEED * dt;

      if (this.canStand(this.playerPos.x + stepX, this.playerPos.y)) this.playerPos.x += stepX;
      if (this.canStand(this.playerPos.x, this.playerPos.y + stepY)) this.playerPos.y += stepY;
      this.updateFacing(isoDx, isoDy);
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
    } else {
      this.playerSprite.texture = frames[0];
    }

    this.syncPlayerSprite();
    this.updateCamera();
    this.updateLighting();
    this.updateActivePrompt();

    if (performance.now() - this.lastUiEmit > 250) {
      this.emitState();
    }
  }

  private syncPlayerSprite(): void {
    const iso = gridToIso(this.playerPos.x, this.playerPos.y);
    this.playerSprite.position.set(Math.round(iso.x), Math.round(iso.y + TILE_H / 2));
    this.playerSprite.zIndex = this.playerPos.x + this.playerPos.y + 0.5;
  }

  private updateCamera(): void {
    const iso = gridToIso(this.playerPos.x, this.playerPos.y);
    const targetX = this.app.screen.width / 2 - iso.x;
    const targetY = this.app.screen.height / 2 - iso.y;
    this.worldContainer.x += (targetX - this.worldContainer.x) * 0.14;
    this.worldContainer.y += (targetY - this.worldContainer.y) * 0.14;
    this.worldContainer.x = Math.round(this.worldContainer.x);
    this.worldContainer.y = Math.round(this.worldContainer.y);
  }

  private updateLighting(): void {
    const sample = sampleDayNight(this.state.timeMinutes);
    this.worldContainer.tint = sample.tintHex;

    const isNight = sample.phaseLabel === 'NIGHT';
    const isDusk = sample.phaseLabel === 'DUSK';
    this.emissiveLayer.alpha = isNight ? 0.95 : isDusk ? 0.65 : 0.22;

    this.nightOverlay.clear();
    this.nightOverlay.rect(0, 0, this.app.screen.width, this.app.screen.height);
    this.nightOverlay.fill({ color: sample.overlayColor, alpha: sample.overlayAlpha });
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
