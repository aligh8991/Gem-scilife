import './ui/styles.css';
import { NeonGameEngine } from './game/engine';
import { GameHud } from './ui/hud';
import { CustomizerDrawer } from './ui/customizerDrawer';

function ensurePortraitPill(): void {
  const existing = document.querySelector('.rotate-hint, .orientation-overlay, [data-rotate-overlay]');
  if (existing) {
    existing.classList.add('rotate-hint');
    return;
  }
  const pill = document.createElement('div');
  pill.className = 'rotate-hint';
  pill.textContent = 'Rotate phone for wider view';
  document.body.appendChild(pill);
}

async function toggleFullscreen(): Promise<void> {
  try {
    if (!document.fullscreenElement) {
      await document.documentElement.requestFullscreen();
    } else {
      await document.exitFullscreen();
    }
  } catch {
    // Fullscreen may be blocked by embedded webviews; ignore safely.
  }
}

async function bootstrap(): Promise<void> {
  const canvasMount = document.getElementById('game-canvas')!;
  const uiRoot = document.getElementById('ui-root')!;

  let hud: GameHud | null = null;
  let drawer: CustomizerDrawer | null = null;
  let engineRef: NeonGameEngine | null = null;
  let zoomBadge: HTMLDivElement | null = null;

  const engine = new NeonGameEngine((state) => {
    hud?.render(state);
    if (zoomBadge) {
      zoomBadge.textContent = `${Math.round(state.zoom * 50)}%`;
    }
    if (engineRef) {
      drawer?.sync(state.customization, engineRef.getApartmentThemeId());
    }
  });
  engineRef = engine;

  await engine.init(canvasMount);

  drawer = new CustomizerDrawer({
    customization: {
      skinTone: '#f5c7a3',
      hairColor: '#29f0ff',
      jacketColor: '#f7df38',
      accentColor: '#ff2a85',
      visorColor: '#29f0ff',
      pantsColor: '#28304d',
      hairStyle: 'spikes'
    },
    apartmentThemeId: engine.getApartmentThemeId(),
    onChangeCharacter: (partial) => engine.setCustomization(partial),
    onChangeApartment: (theme) => engine.setApartmentTheme(theme)
  });
  uiRoot.appendChild(drawer.element);

  hud = new GameHud(uiRoot, {
    onJoystick: (x, y) => engine.setJoystick(x, y),
    onInteract: () => engine.triggerInteract()
  });

  const controls = document.createElement('div');
  controls.className = 'sv-topbar-actions';

  zoomBadge = document.createElement('div');
  zoomBadge.className = 'sv-badge';
  zoomBadge.textContent = '100%';

  const customizeBtn = document.createElement('button');
  customizeBtn.type = 'button';
  customizeBtn.className = 'sv-btn';
  customizeBtn.textContent = 'CUSTOMIZE';
  customizeBtn.addEventListener('click', () => drawer?.toggle());

  const muteBtn = document.createElement('button');
  muteBtn.type = 'button';
  muteBtn.className = 'sv-btn sv-btn--gold';
  muteBtn.textContent = 'SFX: ON';
  muteBtn.addEventListener('click', () => {
    const muted = engine.toggleMute();
    muteBtn.textContent = muted ? 'SFX: OFF' : 'SFX: ON';
  });

  const fsBtn = document.createElement('button');
  fsBtn.type = 'button';
  fsBtn.className = 'sv-btn sv-btn--pink';
  fsBtn.textContent = 'FULLSCREEN';
  const syncFsLabel = () => {
    fsBtn.textContent = document.fullscreenElement ? 'EXIT FS' : 'FULLSCREEN';
  };
  fsBtn.addEventListener('click', async () => {
    await toggleFullscreen();
    syncFsLabel();
  });
  document.addEventListener('fullscreenchange', syncFsLabel);

  controls.append(zoomBadge, customizeBtn, muteBtn, fsBtn);
  uiRoot.appendChild(controls);

  ensurePortraitPill();
}

bootstrap();
