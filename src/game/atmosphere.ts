import { Container, Graphics } from 'pixi.js';
import { gridToIso } from './iso';
import { TILE_H } from '../config/constants';
import type { ZoneId } from '../types';

interface RainDrop {
  x: number;
  y: number;
  len: number;
  speed: number;
}

interface Ripple {
  gx: number;
  gy: number;
  age: number;
  maxAge: number;
}

export class AtmosphereSystem {
  public readonly rainLayer = new Graphics();
  public readonly rippleLayer = new Graphics();
  public readonly steamLayer = new Graphics();

  private drops: RainDrop[] = [];
  private ripples: Ripple[] = [];
  private width = 960;
  private height = 540;
  private steamTime = 0;

  constructor() {
    for (let i = 0; i < 65; i++) {
      this.drops.push({
        x: Math.random() * 1280,
        y: Math.random() * 720,
        len: 10 + Math.random() * 12,
        speed: 360 + Math.random() * 180
      });
    }
  }

  public mount(worldContainer: Container, stage: Container): void {
    worldContainer.addChild(this.rippleLayer);
    worldContainer.addChild(this.steamLayer);
    stage.addChild(this.rainLayer);
  }

  public resize(width: number, height: number): void {
    this.width = width;
    this.height = height;
  }

  public update(dt: number, zoneId: ZoneId, intensity: number): void {
    const isStreet = zoneId === 'street';
    const rainActive = isStreet && intensity > 0.05;

    // 1. Rain streaks (screen-space diagonal drizzle)
    this.rainLayer.clear();
    if (rainActive) {
      for (const d of this.drops) {
        d.x -= d.speed * 0.22 * dt;
        d.y += d.speed * dt;
        if (d.y > this.height + 20 || d.x < -20) {
          d.x = Math.random() * (this.width + 160);
          d.y = -20 - Math.random() * 60;
        }
        this.rainLayer.moveTo(d.x, d.y);
        this.rainLayer.lineTo(d.x - d.len * 0.22, d.y + d.len);
      }
      this.rainLayer.stroke({ width: 1, color: 0x9deeff, alpha: 0.32 * intensity });
    }

    // 2. Puddle ripples (world-space street asphalt)
    this.rippleLayer.clear();
    if (rainActive) {
      if (Math.random() < dt * 4.5 * intensity && this.ripples.length < 10) {
        this.ripples.push({
          gx: 2.5 + Math.random() * 6.2,
          gy: 3.5 + Math.random() * 5.2,
          age: 0,
          maxAge: 0.75 + Math.random() * 0.45
        });
      }

      for (let i = this.ripples.length - 1; i >= 0; i--) {
        const r = this.ripples[i];
        r.age += dt;
        if (r.age >= r.maxAge) {
          this.ripples.splice(i, 1);
          continue;
        }
        const t = r.age / r.maxAge;
        const iso = gridToIso(r.gx, r.gy);
        this.rippleLayer.ellipse(iso.x, iso.y + TILE_H / 2, 4 + t * 14, 2 + t * 6);
        this.rippleLayer.stroke({ width: 1, color: 0x29f0ff, alpha: (1 - t) * 0.45 * intensity });
      }
    } else {
      this.ripples = [];
    }

    // 3. Rising ramen stall steam puffs on the street
    this.steamLayer.clear();
    if (isStreet) {
      this.steamTime += dt;
      const iso = gridToIso(5, 1);
      for (let i = 0; i < 3; i++) {
        const phase = (this.steamTime * 0.8 + i * 0.33) % 1;
        const sx = iso.x + Math.sin(phase * Math.PI * 2 + i) * 4;
        const sy = iso.y - 12 - phase * 22;
        this.steamLayer.circle(sx, sy, 2 + phase * 3);
        this.steamLayer.fill({ color: 0xe8edf5, alpha: (1 - phase) * 0.28 });
      }
    }
  }
}
