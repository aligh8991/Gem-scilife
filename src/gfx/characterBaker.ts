import { Texture } from 'pixi.js';
import { PALETTE, rampHex } from '../config/palette';
import type { CharacterCustomization } from '../types';
import { bufferToTexture, createPixelBuffer, drawAsciiStamp, stampEllipseShadow } from './pixelArtCore';

export type FacingDir = 'se' | 'sw' | 'ne' | 'nw';

const FRONT_IDLE = [
  '.........OOOOOO.........',
  '........OHHHHHHO........',
  '.......OHHLLLLHHO.......',
  '......OHHHHHHHHHHO......',
  '......OSSSSSSSSSSO......',
  '......OSVSSSSSVSO......',
  '......OSESSBBESSO......',
  '......OSSSSSSSSSO......',
  '.......OSSSSSSSO.......',
  '........OOOOOOO........',
  '.......OJJJJJJJJO.......',
  '......OJJACCCAJJJO......',
  '.....OJJJJAOOAJJJJO.....',
  '.....OJJJJJOOJJJJJO.....',
  '.....OSSSJJJJJJSSSO.....',
  '......OOOSDDDDJOOO......',
  '........OPPPPPPO........',
  '........OPPOOPPO........',
  '........OPPOOPPO........',
  '.......OBBBOOBBBO.......',
  '.......OAAAOOBBBO.......',
  '........OOOOOOOO........'
];

const FRONT_STEP_L = [
  '........OOOOOO..........',
  '.......OHHHHHHO.........',
  '......OHHLLLLHHO........',
  '......OHHHHHHHHHHO......',
  '......OSSSSSSSSSSO......',
  '......OSVSSSSSVSO......',
  '......OSESSBBESSO......',
  '......OSSSSSSSSSO......',
  '.......OSSSSSSSO.......',
  '........OOOOOOO........',
  '.......OJJJJJJJJO.......',
  '......OJJACCCAJJJO......',
  '.....OJJJJAOOAJJJJO.....',
  '.....OJJJJJOOJJJJJO.....',
  '.....OSSSJJJJJJSSSO.....',
  '......OOOSDDDDJOOO......',
  '.......OPPP..PPPO.......',
  '......OBBBO..OPPO.......',
  '......OAAAO..OBBBO......',
  '.......OOOO..OAAAO......',
  '..............OOOO......',
  '........................'
];

const FRONT_STEP_R = [
  '..........OOOOOO........',
  '.........OHHHHHHO.......',
  '........OHHLLLLHHO......',
  '......OHHHHHHHHHHO......',
  '......OSSSSSSSSSSO......',
  '......OSVSSSSSVSO......',
  '......OSESSBBESSO......',
  '......OSSSSSSSSSO......',
  '.......OSSSSSSSO.......',
  '........OOOOOOO........',
  '.......OJJJJJJJJO.......',
  '......OJJACCCAJJJO......',
  '.....OJJJJAOOAJJJJO.....',
  '.....OJJJJJOOJJJJJO.....',
  '.....OSSSJJJJJJSSSO.....',
  '......OOOSDDDDJOOO......',
  '.......OPPP..PPPO.......',
  '.......OPPO..OBBBO......',
  '......OBBBO..OAAAO......',
  '......OAAAO...OOOO......',
  '.......OOOO.............',
  '........................'
];

const BACK_IDLE = [
  '.........OOOOOO.........',
  '........OHHHHHHO........',
  '.......OHHLLLLHHO.......',
  '......OHHHHHHHHHHO......',
  '......OHHHHHHHHHHO......',
  '......OHHDDDDDHHHO......',
  '......OHHHHHHHHHHO......',
  '......OHHHHHHHHHHO......',
  '.......OHHHHHHHHO.......',
  '........OOOOOOO........',
  '.......OJJJJJJJJO.......',
  '......OJJJJAAJJJJO......',
  '.....OJJJJJAAJJJJJO.....',
  '.....OJJJJJAAJJJJJO.....',
  '.....OSSSJJJJJJSSSO.....',
  '......OOOSDDDDJOOO......',
  '........OPPPPPPO........',
  '........OPPOOPPO........',
  '........OPPOOPPO........',
  '.......OBBBOOBBBO.......',
  '.......OAAAOOBBBO.......',
  '........OOOOOOOO........'
];

function applyHairStyle(rows: string[], style: CharacterCustomization['hairStyle']): string[] {
  const copy = [...rows];
  if (style === 'mohawk') {
    copy[0] = '..........OOOO..........';
    copy[1] = '..........OAAO..........';
    copy[2] = '.........OHAAHHO........';
  } else if (style === 'bob') {
    copy[3] = '.....OHHHHHHHHHHHO......';
    copy[4] = '.....OHSSSSSSSSSHO......';
    copy[5] = '.....OHSVSSSSSVSHO......';
    copy[6] = '.....OHESSBBESSHO.......';
    copy[7] = '.....OHSSSSSSSSSHO......';
  }
  return copy;
}

function bakeSingleFrame(
  config: CharacterCustomization,
  dir: FacingDir,
  pose: 'idle' | 'stepL' | 'stepR'
): Texture {
  const buf = createPixelBuffer(32, 44);
  const isBack = dir === 'ne' || dir === 'nw';
  const flipX = dir === 'sw' || dir === 'nw';

  stampEllipseShadow(buf, 16, 38, 8, 3.2, 0.45);

  const baseRows = isBack
    ? BACK_IDLE
    : pose === 'idle'
    ? FRONT_IDLE
    : pose === 'stepL'
    ? FRONT_STEP_L
    : FRONT_STEP_R;

  const rows = applyHairStyle(baseRows, config.hairStyle);

  const palette: Record<string, string> = {
    O: PALETTE.ink,
    H: config.hairColor,
    L: rampHex(config.hairColor, 0.36),
    S: config.skinTone,
    D: rampHex(config.jacketColor, -0.32),
    J: config.jacketColor,
    A: config.accentColor,
    V: config.visorColor,
    E: PALETTE.ink,
    B: rampHex(config.accentColor, 0.25),
    P: config.pantsColor,
    C: '#fff6c2'
  };

  drawAsciiStamp(buf, 4, 14, rows, palette, flipX);
  return bufferToTexture(buf);
}

export function bakePlayerSpriteSet(
  config: CharacterCustomization
): Record<FacingDir, [Texture, Texture, Texture]> {
  const dirs: FacingDir[] = ['se', 'sw', 'ne', 'nw'];
  const out = {} as Record<FacingDir, [Texture, Texture, Texture]>;
  for (const d of dirs) {
    out[d] = [
      bakeSingleFrame(config, d, 'idle'),
      bakeSingleFrame(config, d, 'stepL'),
      bakeSingleFrame(config, d, 'stepR')
    ];
  }
  return out;
}
