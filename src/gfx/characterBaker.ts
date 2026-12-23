import type { Texture } from 'pixi.js';
import type { CharacterCustomization } from '../types';
import {
  bufferToTexture,
  createPixelBuffer,
  drawAsciiStamp,
  rampHex,
  stampEllipseShadow
} from './pixelArtCore';

export type FacingDir = 'down' | 'up' | 'left' | 'right';

const BODY_ROWS_DOWN: string[] = [
  '....OOOOOOOO....',
  '...OHHHHHHHHO...',
  '..OHHHHHHHHHHO..',
  '..OSSSSSSSSSSO..',
  '..OSSEEEEEESSO..',
  '..OSSSSSSSSSSO..',
  '...OSSSSSSSO....',
  '..OJJJJJJJJJO...',
  '.OJJAAJJAAJJJO..',
  '.OJJJJJJJJJJJO..',
  '..OJJJJJJJJJO...',
  '..OPPPPOOPPO....',
  '..OPPPPOOPPO....',
  '..OBBBBOOBBBO...',
  '...OOOO..OOOO...'
];

const BODY_ROWS_UP: string[] = [
  '....OOOOOOOO....',
  '...OHHHHHHHHO...',
  '..OHHHHHHHHHHO..',
  '..OHHHHHHHHHHO..',
  '..OHHHHHHHHHHO..',
  '..OHHHHHHHHHHO..',
  '...OHHHHHHHHO...',
  '..OJJJJJJJJJO...',
  '.OJJJJJJJJJJJO..',
  '.OJJJJJJJJJJJO..',
  '..OJJJJJJJJJO...',
  '..OPPPPOOPPO....',
  '..OPPPPOOPPO....',
  '..OBBBBOOBBBO...',
  '...OOOO..OOOO...'
];

const BODY_ROWS_SIDE: string[] = [
  '.....OOOOOOOO...',
  '....OHHHHHHHO...',
  '...OHHHHHHHHHO..',
  '...OSSSSSSSSO...',
  '...OSSEEEEESO...',
  '...OSSSSSSSSO...',
  '....OSSSSSSO....',
  '...OJJJJJJJJO...',
  '...OJJAAJJJJO...',
  '...OJJJJJJJJO...',
  '....OPPPOPPO....',
  '....OPPPOPPO....',
  '....OBBBOBBBO...',
  '.....OOO..OOO...'
];

function buildPalette(config: CharacterCustomization): Record<string, string> {
  return {
    O: '#100e20',
    H: config.hairColor,
    S: config.skinTone,
    E: config.visorColor,
    J: config.jacketColor,
    A: config.accentColor,
    P: config.pantsColor,
    B: rampHex(config.pantsColor, -0.35)
  };
}

function bakeFrame(
  config: CharacterCustomization,
  dir: FacingDir,
  frameIndex: number
): Texture {
  const width = 24;
  const height = 28;
  const buf = createPixelBuffer(width, height);
  const palette = buildPalette(config);

  const bobY = frameIndex === 1 ? -1 : 0;
  const flipX = dir === 'right';
  const rows =
    dir === 'up'
      ? BODY_ROWS_UP
      : dir === 'left' || dir === 'right'
        ? BODY_ROWS_SIDE
        : BODY_ROWS_DOWN;

  stampEllipseShadow(buf, 12, 24, 6, 2.5, 0.42);
  drawAsciiStamp(buf, rows, palette, 4, 7 + bobY, flipX);

  // Subtle stride offset on legs for walk frames 0 and 2
  if (frameIndex !== 1) {
    const strideX = frameIndex === 0 ? -1 : 1;
    const legRows = ['OBBO', 'OOOO'];
    drawAsciiStamp(buf, legRows, palette, 6 + strideX, 20, flipX);
    drawAsciiStamp(buf, legRows, palette, 12 - strideX, 20, flipX);
  }

  return bufferToTexture(buf);
}

export function bakePlayerSpriteSet(
  config: CharacterCustomization
): Record<FacingDir, [Texture, Texture, Texture]> {
  const dirs: FacingDir[] = ['down', 'up', 'left', 'right'];
  const result = {} as Record<FacingDir, [Texture, Texture, Texture]>;

  for (const dir of dirs) {
    result[dir] = [
      bakeFrame(config, dir, 0),
      bakeFrame(config, dir, 1),
      bakeFrame(config, dir, 2)
    ];
  }

  return result;
}
