import './ui/styles.css';
import { NeonGameEngine } from './game/engine';
import { GameHud } from './ui/hud';

async function bootstrap(): Promise<void> {
  const canvasMount = document.getElementById('game-canvas')!;
  const uiRoot = document.getElementById('ui-root')!;

  let hud: GameHud | null = null;
  const engine = new NeonGameEngine((state) => {
    hud?.render(state);
  });

  hud = new GameHud(uiRoot, {
    onJoystick: (x, y) => engine.setJoystick(x, y),
    onInteract: () => engine.triggerInteract()
  });

  await engine.init(canvasMount);
}

bootstrap();
