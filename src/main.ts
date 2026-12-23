import './ui/styles.css';
import { NeonGameEngine } from './game/engine';
import { GameHud } from './ui/hud';
import { CustomizerDrawer } from './ui/customizerDrawer';

async function bootstrap(): Promise<void> {
  const canvasMount = document.getElementById('game-canvas')!;
  const uiRoot = document.getElementById('ui-root')!;

  let hud: GameHud | null = null;
  let drawer: CustomizerDrawer | null = null;
  let engineRef: NeonGameEngine | null = null;

  const engine = new NeonGameEngine((state) => {
    hud?.render(state);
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

  // Add floating Customize & Mute buttons cleanly inside uiRoot
  const controls = document.createElement('div');
  Object.assign(controls.style, {
    position: 'fixed',
    top: '16px',
    right: '16px',
    display: 'flex',
    gap: '8px',
    zIndex: '45'
  });

  const customizeBtn = document.createElement('button');
  customizeBtn.type = 'button';
  customizeBtn.textContent = 'CUSTOMIZE';
  Object.assign(customizeBtn.style, {
    background: 'rgba(14, 14, 28, 0.92)',
    color: '#29f0ff',
    border: '1px solid #29f0ff',
    borderRadius: '6px',
    padding: '6px 10px',
    fontSize: '11px',
    fontWeight: '700',
    letterSpacing: '0.6px',
    cursor: 'pointer'
  });
  customizeBtn.addEventListener('click', () => drawer?.toggle());

  const muteBtn = document.createElement('button');
  muteBtn.type = 'button';
  muteBtn.textContent = 'SFX: ON';
  Object.assign(muteBtn.style, {
    background: 'rgba(14, 14, 28, 0.92)',
    color: '#f7df38',
    border: '1px solid #f7df38',
    borderRadius: '6px',
    padding: '6px 10px',
    fontSize: '11px',
    fontWeight: '700',
    letterSpacing: '0.6px',
    cursor: 'pointer'
  });
  muteBtn.addEventListener('click', () => {
    const muted = engine.toggleMute();
    muteBtn.textContent = muted ? 'SFX: OFF' : 'SFX: ON';
  });

  controls.append(customizeBtn, muteBtn);
  uiRoot.appendChild(controls);
}

bootstrap();
