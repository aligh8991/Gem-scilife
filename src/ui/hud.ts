import type { GameState } from '../types';

export interface GameHudCallbacks {
  onJoystick: (x: number, y: number) => void;
  onInteract: () => void;
}

function formatClock(minutes: number): { time: string; phase: string } {
  const total = Math.floor(minutes) % 1440;
  const h = Math.floor(total / 60);
  const m = total % 60;
  const suffix = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  const time = `${h12}:${String(m).padStart(2, '0')} ${suffix}`;
  const phase = h >= 20 || h < 6 ? 'NIGHT' : h >= 17 ? 'DUSK' : 'DAY';
  return { time, phase };
}

export class GameHud {
  private root: HTMLElement;
  private callbacks: GameHudCallbacks;

  private clockEl: HTMLDivElement;
  private zoneEl: HTMLDivElement;
  private creditsEl: HTMLDivElement;
  private energyFillEl: HTMLDivElement;
  private energyTextEl: HTMLSpanElement;

  private promptEl: HTMLDivElement;
  private promptTitleEl: HTMLDivElement;
  private promptDescEl: HTMLDivElement;
  private promptBtnEl: HTMLButtonElement;

  private toastEl: HTMLDivElement;
  private interactBtn: HTMLButtonElement;

  private stickZone: HTMLDivElement;
  private stickKnob: HTMLDivElement;
  private stickPointerId: number | null = null;

  constructor(root: HTMLElement, callbacks: GameHudCallbacks) {
    this.root = root;
    this.callbacks = callbacks;

    // 1. Stardew-style Top-Left Clock + Stats Frame
    const clockCard = document.createElement('div');
    clockCard.className = 'sv-panel sv-clock-hud hud-interactive';

    const topRow = document.createElement('div');
    topRow.className = 'sv-clock-top';
    this.clockEl = document.createElement('div');
    this.clockEl.textContent = 'DAY 1 · 8:30 PM';
    this.creditsEl = document.createElement('div');
    this.creditsEl.className = 'sv-credits';
    this.creditsEl.textContent = '€$200';
    topRow.append(this.clockEl, this.creditsEl);

    this.zoneEl = document.createElement('div');
    this.zoneEl.className = 'sv-zone-label';
    this.zoneEl.textContent = 'MEGABUILDING APT · NIGHT';

    const energyWrap = document.createElement('div');
    energyWrap.className = 'sv-energy-wrap';
    const eLabel = document.createElement('span');
    eLabel.className = 'sv-energy-label';
    eLabel.textContent = 'EN';
    const track = document.createElement('div');
    track.className = 'sv-energy-track';
    this.energyFillEl = document.createElement('div');
    this.energyFillEl.className = 'sv-energy-fill';
    this.energyFillEl.style.width = '80%';
    track.appendChild(this.energyFillEl);

    this.energyTextEl = document.createElement('span');
    this.energyTextEl.className = 'sv-stat-row';
    this.energyTextEl.textContent = '80/100';

    energyWrap.append(eLabel, track, this.energyTextEl);
    clockCard.append(topRow, this.zoneEl, energyWrap);
    this.root.appendChild(clockCard);

    // 2. Bottom-Left Virtual Joystick
    this.stickZone = document.createElement('div');
    this.stickZone.className = 'sv-joystick-zone';
    this.stickKnob = document.createElement('div');
    this.stickKnob.className = 'sv-joystick-knob';
    this.stickZone.appendChild(this.stickKnob);
    this.root.appendChild(this.stickZone);
    this.bindJoystick();

    // 3. Bottom-Right Interact Button
    this.interactBtn = document.createElement('button');
    this.interactBtn.type = 'button';
    this.interactBtn.className = 'sv-interact-btn';
    this.interactBtn.textContent = 'ACT';
    this.interactBtn.disabled = true;
    this.interactBtn.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      this.callbacks.onInteract();
    });
    this.root.appendChild(this.interactBtn);

    // 4. Stardew-style Context Prompt Banner
    this.promptEl = document.createElement('div');
    this.promptEl.className = 'sv-panel hud-prompt';
    this.promptEl.style.display = 'none';

    const promptText = document.createElement('div');
    this.promptTitleEl = document.createElement('div');
    this.promptTitleEl.className = 'hud-prompt-title';
    this.promptDescEl = document.createElement('div');
    this.promptDescEl.className = 'hud-prompt-desc';
    promptText.append(this.promptTitleEl, this.promptDescEl);

    this.promptBtnEl = document.createElement('button');
    this.promptBtnEl.type = 'button';
    this.promptBtnEl.addEventListener('click', () => this.callbacks.onInteract());

    this.promptEl.append(promptText, this.promptBtnEl);
    this.root.appendChild(this.promptEl);

    // 5. Toast
    this.toastEl = document.createElement('div');
    this.toastEl.className = 'sv-panel hud-toast';
    this.toastEl.style.display = 'none';
    this.root.appendChild(this.toastEl);
  }

  private bindJoystick(): void {
    const maxRadius = 34;

    const updateStick = (clientX: number, clientY: number) => {
      const rect = this.stickZone.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      let dx = clientX - cx;
      let dy = clientY - cy;
      const dist = Math.hypot(dx, dy);
      if (dist > maxRadius) {
        dx = (dx / dist) * maxRadius;
        dy = (dy / dist) * maxRadius;
      }
      this.stickKnob.style.transform = `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px)`;
      this.callbacks.onJoystick(dx / maxRadius, dy / maxRadius);
    };

    const resetStick = () => {
      this.stickPointerId = null;
      this.stickKnob.style.transform = 'translate(0px, 0px)';
      this.callbacks.onJoystick(0, 0);
    };

    this.stickZone.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      this.stickPointerId = e.pointerId;
      this.stickZone.setPointerCapture(e.pointerId);
      updateStick(e.clientX, e.clientY);
    });

    this.stickZone.addEventListener('pointermove', (e) => {
      if (e.pointerId !== this.stickPointerId) return;
      e.stopPropagation();
      updateStick(e.clientX, e.clientY);
    });

    this.stickZone.addEventListener('pointerup', (e) => {
      if (e.pointerId === this.stickPointerId) resetStick();
    });
    this.stickZone.addEventListener('pointercancel', (e) => {
      if (e.pointerId === this.stickPointerId) resetStick();
    });
  }

  public render(state: GameState): void {
    const { time, phase } = formatClock(state.timeMinutes);
    this.clockEl.textContent = `DAY ${state.day} · ${time}`;
    this.creditsEl.textContent = `€$${state.credits}`;
    this.zoneEl.textContent = `${state.zoneId === 'apartment' ? 'MEGABUILDING APT' : 'NEON STREET'} · ${phase}`;

    const pct = Math.max(0, Math.min(100, (state.energy / state.maxEnergy) * 100));
    this.energyFillEl.style.width = `${pct}%`;
    this.energyTextEl.textContent = `${Math.round(state.energy)}/${state.maxEnergy}`;

    if (state.activePrompt) {
      this.interactBtn.disabled = false;
      this.promptEl.style.display = 'flex';
      this.promptTitleEl.textContent = state.activePrompt.label;
      this.promptDescEl.textContent = state.activePrompt.description;
      this.promptBtnEl.textContent = state.activePrompt.actionLabel;
    } else {
      this.interactBtn.disabled = true;
      this.promptEl.style.display = 'none';
    }

    if (state.toast) {
      this.toastEl.textContent = state.toast;
      this.toastEl.style.display = 'block';
    } else {
      this.toastEl.style.display = 'none';
    }
  }
}
