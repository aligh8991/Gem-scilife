import { formatClock, sampleDayNight } from '../game/dayNight';
import type { GameState } from '../types';

export interface HudCallbacks {
  onJoystick: (x: number, y: number) => void;
  onInteract: () => void;
}

export class GameHud {
  private root: HTMLElement;
  private zoneEl!: HTMLElement;
  private clockEl!: HTMLElement;
  private creditsEl!: HTMLElement;
  private energyTextEl!: HTMLElement;
  private energyFillEl!: HTMLElement;
  private infoEl!: HTMLElement;
  private interactBtn!: HTMLButtonElement;
  private toastEl!: HTMLElement;

  constructor(root: HTMLElement, callbacks: HudCallbacks) {
    this.root = root;
    this.build(callbacks);
  }

  private build(callbacks: HudCallbacks): void {
    this.root.innerHTML = `
      <div id="rotate-overlay">
        <div class="rotate-badge">Rotate phone to landscape</div>
      </div>

      <div class="hud-top">
        <div class="hud-card">
          <div id="hud-zone" class="hud-yellow">MEGABUILDING APT</div>
          <div id="hud-clock" class="hud-accent">DAY 1 • 20:30 • NIGHT</div>
        </div>
        <div class="hud-card">
          <div id="hud-credits" class="hud-yellow">€$ 200</div>
          <div id="hud-energy-text">EN 80/100</div>
          <div class="energy-track"><div id="hud-energy-fill" class="energy-fill"></div></div>
        </div>
      </div>

      <div id="hud-toast" class="toast" style="display:none;"></div>

      <div id="joystick-base" class="joystick-base">
        <div id="joystick-knob" class="joystick-knob"></div>
      </div>

      <div class="interact-wrap">
        <div id="interact-info" class="interact-info" style="display:none;"></div>
        <button id="interact-btn" class="interact-btn" disabled>INTERACT</button>
      </div>
    `;

    this.zoneEl = this.root.querySelector('#hud-zone')!;
    this.clockEl = this.root.querySelector('#hud-clock')!;
    this.creditsEl = this.root.querySelector('#hud-credits')!;
    this.energyTextEl = this.root.querySelector('#hud-energy-text')!;
    this.energyFillEl = this.root.querySelector('#hud-energy-fill')!;
    this.infoEl = this.root.querySelector('#interact-info')!;
    this.interactBtn = this.root.querySelector('#interact-btn')!;
    this.toastEl = this.root.querySelector('#hud-toast')!;

    this.interactBtn.addEventListener('click', () => callbacks.onInteract());

    // Fixed virtual joystick
    const base = this.root.querySelector('#joystick-base') as HTMLElement;
    const knob = this.root.querySelector('#joystick-knob') as HTMLElement;
    const maxRadius = 28;
    let activeId: number | null = null;

    const reset = () => {
      activeId = null;
      knob.style.transform = 'translate(0px, 0px)';
      callbacks.onJoystick(0, 0);
    };

    const move = (clientX: number, clientY: number) => {
      const rect = base.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const dx = clientX - cx;
      const dy = clientY - cy;
      const dist = Math.hypot(dx, dy);
      const clamped = Math.min(dist, maxRadius);
      const angle = Math.atan2(dy, dx);
      const ox = Math.cos(angle) * clamped;
      const oy = Math.sin(angle) * clamped;
      knob.style.transform = `translate(${ox}px, ${oy}px)`;
      callbacks.onJoystick(ox / maxRadius, oy / maxRadius);
    };

    base.addEventListener('pointerdown', (e) => {
      activeId = e.pointerId;
      base.setPointerCapture(e.pointerId);
      move(e.clientX, e.clientY);
    });

    base.addEventListener('pointermove', (e) => {
      if (e.pointerId !== activeId) return;
      move(e.clientX, e.clientY);
    });

    base.addEventListener('pointerup', reset);
    base.addEventListener('pointercancel', reset);
  }

  public render(state: GameState): void {
    const sample = sampleDayNight(state.timeMinutes);
    this.zoneEl.textContent = state.zoneId === 'apartment' ? 'MEGABUILDING APT' : 'NEON STREET DISTRICT';
    this.clockEl.textContent = `DAY ${state.day} • ${formatClock(state.timeMinutes)} • ${sample.phaseLabel}`;
    this.creditsEl.textContent = `€$ ${state.credits}`;
    this.energyTextEl.textContent = `EN ${Math.round(state.energy)}/${state.maxEnergy}`;
    this.energyFillEl.style.width = `${(state.energy / state.maxEnergy) * 100}%`;

    if (state.toast) {
      this.toastEl.style.display = 'block';
      this.toastEl.textContent = state.toast;
    } else {
      this.toastEl.style.display = 'none';
    }

    if (state.activePrompt) {
      this.infoEl.style.display = 'block';
      this.infoEl.textContent = `${state.activePrompt.label} — ${state.activePrompt.description}`;
      this.interactBtn.disabled = false;
      this.interactBtn.textContent = state.activePrompt.actionLabel;
    } else {
      this.infoEl.style.display = 'none';
      this.interactBtn.disabled = true;
      this.interactBtn.textContent = 'INTERACT';
    }
  }
}
