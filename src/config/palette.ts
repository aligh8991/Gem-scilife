/**
 * Hue-shifted Cyberpunk 2077-inspired palette & ramp helpers.
 * Shadows shift cooler (indigo/plum), highlights shift warmer (pale gold/cream).
 */
export const PALETTE = {
  // Outlines & Voids (never harsh pure black)
  void: '#070811',
  ink: '#100e20',
  shadow: '#16172c',

  // Apartment Surfaces (warm-cool cozy slate-wood balance)
  aptFloorA: '#23263d',
  aptFloorB: '#2b2e4a',
  aptFloorHi: '#3d4163',
  aptRugA: '#5a163a',
  aptRugB: '#862054',
  aptWallBase: '#292d47',
  aptWallTop: '#41476b',
  aptWallTrim: '#fcee0a',

  // Street Surfaces
  asphaltA: '#171b2b',
  asphaltB: '#1f253a',
  asphaltWet: '#2b3b5a',
  sidewalkA: '#373e56',
  sidewalkB: '#4a526e',
  crosswalk: '#e3e8f2',

  // Cyberpunk Neons
  neonYellow: '#fcee0a',
  neonCyan: '#00f0ff',
  neonPink: '#ff007f',
  neonGreen: '#39ff14',
  neonAmber: '#ff9e00',
  neonPurple: '#9b5de5',

  // Props
  bedFrame: '#383d59',
  bedSheet: '#d92662',
  bedPillow: '#d4dce8',
  metalDark: '#23283d',
  metalMid: '#48526e',
  metalLight: '#8593b5',
  woodWarm: '#6b442d',

  // Player
  skin: '#f2be99',
  hair: '#00f0ff',
  jacket: '#fcee0a',
  jacketShade: '#c7aa14',
  pants: '#1c2236',
  boots: '#ff007f'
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
  return alpha >= 1 ? `rgb(${r},${g},${b})` : `rgba(${r},${g},${b},${alpha})`;
}

/**
 * Hue-shifted ramp step:
 * - t < 0: shifts toward cool indigo/plum shadow
 * - t > 0: shifts toward warm pale-gold highlight
 */
export function rampHex(hex: string, t: number, alpha = 1): string {
  const base = hexToRgb(hex);
  const clamped = Math.max(-1, Math.min(1, t));

  if (clamped < 0) {
    const k = -clamped;
    const cool = { r: 22, g: 18, b: 48 };
    return rgba(
      {
        r: base.r * (1 - k * 0.58) + cool.r * (k * 0.25),
        g: base.g * (1 - k * 0.62) + cool.g * (k * 0.22),
        b: base.b * (1 - k * 0.45) + cool.b * (k * 0.35)
      },
      alpha
    );
  }

  const warm = { r: 255, g: 244, b: 204 };
  return rgba(
    {
      r: base.r + (warm.r - base.r) * (clamped * 0.42),
      g: base.g + (warm.g - base.g) * (clamped * 0.38),
      b: base.b + (warm.b - base.b) * (clamped * 0.28)
    },
    alpha
  );
}
