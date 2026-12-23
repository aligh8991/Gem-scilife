/**
 * Stardew-inspired hue-shifted cyberpunk palette.
 * Shadows shift cool indigo/plum; highlights shift warm pale-gold/cream.
 */
export const PALETTE = {
  void: '#090914',
  ink: '#1a1329',
  shadow: '#1e1d36',

  // Cozy Cyberpunk Apartment (warm slate-wood balance, never flat grey)
  aptFloorA: '#35314a',
  aptFloorB: '#423c59',
  aptFloorHi: '#5a5275',
  aptRugA: '#6e1d49',
  aptRugB: '#9e2b65',
  aptWallBase: '#333654',
  aptWallTop: '#565c85',
  aptWallTrim: '#f5d547',

  // Wet Night City Street
  asphaltA: '#1c2033',
  asphaltB: '#252b42',
  asphaltWet: '#32486b',
  sidewalkA: '#434966',
  sidewalkB: '#596182',
  crosswalk: '#e8edf5',

  // Neon Accents (budgeted for focal objects & signage)
  neonYellow: '#f7df38',
  neonCyan: '#29f0ff',
  neonPink: '#ff2a85',
  neonGreen: '#4dff79',
  neonAmber: '#ff9d2e',
  neonPurple: '#a86bff',

  // Furniture & Props
  bedFrame: '#3e3957',
  bedSheet: '#d9386b',
  bedPillow: '#dde4f0',
  metalDark: '#262b42',
  metalMid: '#4f5a7a',
  metalLight: '#8e9bbd',
  woodWarm: '#825236',

  // Stardew-proportioned Character Defaults
  skin: '#f5c7a3',
  hair: '#29f0ff',
  jacket: '#f7df38',
  jacketShade: '#c49d1b',
  pants: '#28304d',
  boots: '#ff2a85'
} as const;

export interface Rgb {
  r: number;
  g: number;
  b: number;
}

export function hexToRgb(hex: string): Rgb {
  const clean = hex.replace('#', '');
  const n = parseInt(clean, 16);
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
}

function clampByte(v: number): number {
  return Math.max(0, Math.min(255, Math.round(v)));
}

export function rgba(rgb: Rgb, alpha = 1): string {
  const r = clampByte(rgb.r);
  const g = clampByte(rgb.g);
  const b = clampByte(rgb.b);
  return alpha >= 1 ? `rgb(${r},${g},${b})` : `rgba(${r},${g},${cb_safe(rgb.b)},${alpha})`;
}

function cb_safe(v: number): number {
  return clampByte(v);
}

export function rampHex(hex: string, t: number, alpha = 1): string {
  const base = hexToRgb(hex);
  const clamped = Math.max(-1, Math.min(1, t));

  if (clamped < 0) {
    const k = -clamped;
    const cool = { r: 28, g: 20, b: 58 };
    return rgba(
      {
        r: base.r * (1 - k * 0.54) + cool.r * (k * 0.28),
        g: base.g * (1 - k * 0.58) + cool.g * (k * 0.24),
        b: base.b * (1 - k * 0.42) + cool.b * (k * 0.36)
      },
      alpha
    );
  }

  const warm = { r: 255, g: 244, b: 210 };
  return rgba(
    {
      r: base.r + (warm.r - base.r) * (clamped * 0.44),
      g: base.g + (warm.g - base.g) * (clamped * 0.39),
      b: base.b + (warm.b - base.b) * (clamped * 0.28)
    },
    alpha
  );
}
