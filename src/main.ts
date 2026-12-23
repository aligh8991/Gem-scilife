import './ui/styles.css';
import { NeonGameEngine } from './game/engine';
import { GameHud } from './ui/hud';
import { CustomizerDrawer } from './ui/customizerDrawer';
import { JournalDrawer } from './ui/journalDrawer';
import { InventoryDrawer } from './ui/inventoryDrawer';

function ensureLandscapeGate(): void {
  if (document.querySelector('.landscape-gate')) return;
  const gate = document.createElement('div');
  gate.className = 'landscape-gate';

  const title = document.createElement('div');
  title.className = 'landscape-gate-title';
  title.textContent = 'ROTATE TO LANDSCAPE';

  const sub = document.createElement('div');
  sub.className = 'landscape-gate-sub';
  sub.textContent = 'This mobile browser game is locked to landscape mode. Turn your phone sideways to play.';

  gate.append(title, sub);
  document.body.appendChild(gate);
}

async function lockLandscapeIfSupported(): Promise<void> {
  try {
    const orient = screen.orientation as ScreenOrientation & { lock?: (mode: 'landscape') => Promise<void> };
    if (orient && typeof orient.lock === 'function') {
      await orient.lock('landscape');
    }
  } catch {
    // Ignore embedded webview restrictions
  }
}

async function toggleFullscreen(): Promise<void> {
  try {
    if (!document.fullscreenElement) {
      await document.documentElement.requestFullscreen();
      await lockLandscapeIfSupported();
    } else {
      await document.exitFullscreen();
    }
  } catch {
    // Ignore embedded webview restrictions
  }
}

async function bootstrap(): Promise<void> {
  const canvasMount = document.getElementById('game-canvas')!;
  const uiRoot = document.getElementById('ui-root')!;

  ensureLandscapeGate();

  let hud: GameHud | null = null;
  let customizer: CustomizerDrawer | null = null;
  let journal: JournalDrawer | null = null;
  let inventory: InventoryDrawer | null = null;
  let engineRef: NeonGameEngine | null = null;
  let zoomBadge: HTMLDivElement | null = null;

  const engine = new NeonGameEngine((state) => {
    hud?.render(state);
    journal?.sync(state);
    inventory?.sync(state);
    if (zoomBadge) {
      zoomBadge.textContent = `${Math.round(state.zoom * 50)}%`;
    }
    if (engineRef) {
      customizer?.sync(state.customization, engineRef.getApartmentThemeId());
    }
  });
  engineRef = engine;

  await engine.init(canvasMount);

  customizer = new CustomizerDrawer({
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
  uiRoot.appendChild(customizer.element);

  journal = new JournalDrawer({
    onSave: () => engine.saveGame(),
    onLoad: () => engine.loadGame(),
    onReset: () => engine.resetGame()
  });
  uiRoot.appendChild(journal.element);

  inventory = new InventoryDrawer({
    onUseSlot: (idx) => engine.useInventorySlot(idx),
    onToggleBuildMode: () => engine.toggleBuildMode(),
    onSelectFurniture: (prop) => engine.selectFurniture(prop)
  });
  uiRoot.appendChild(inventory.element);

  hud = new GameHud(uiRoot, {
    onJoystick: (x, y) => engine.setJoystick(x, y),
    onInteract: () => engine.triggerInteract()
  });

  const controls = document.createElement('div');
  controls.className = 'sv-topbar-actions';

  zoomBadge = document.createElement('div');
  zoomBadge.className = 'sv-badge';
  zoomBadge.textContent = '100%';

  const bagBtn = document.createElement('button');
  bagBtn.type = 'button';
  bagBtn.className = 'sv-btn';
  bagBtn.textContent = 'BAG/BUILD';
  bagBtn.addEventListener('click', () => {
    customizer?.close();
    journal?.close();
    inventory?.toggle();
  });

  const questsBtn = document.createElement('button');
  questsBtn.type = 'button';
  questsBtn.className = 'sv-btn sv-btn--gold';
  questsBtn.textContent = 'GIGS';
  questsBtn.addEventListener('click', () => {
    customizer?.close();
    inventory?.close();
    journal?.toggle();
  });

  const customizeBtn = document.createElement('button');
  customizeBtn.type = 'button';
  customizeBtn.className = 'sv-btn';
  customizeBtn.textContent = 'CUSTOMIZE';
  customizeBtn.addEventListener('click', () => {
    journal?.close();
    inventory?.close();
    customizer?.toggle();
  });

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

  controls.append(zoomBadge, bagBtn, questsBtn, customizeBtn, muteBtn, fsBtn);
  uiRoot.appendChild(controls);
}

bootstrap();
