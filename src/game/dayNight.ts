export interface LightingSample {
  tintHex: number;
  overlayColor: number;
  overlayAlpha: number;
  phaseLabel: string;
}

/**
 * Computes Cyberpunk 2077-inspired lighting from in-game minutes (0..1439).
 */
export function sampleDayNight(timeMinutes: number): LightingSample {
  const hour = (timeMinutes % 1440) / 60;

  if (hour >= 6 && hour < 10) {
    // Dawn smog amber
    return {
      tintHex: 0xffd5b5,
      overlayColor: 0xff7b3a,
      overlayAlpha: 0.08,
      phaseLabel: 'DAWN'
    };
  }
  if (hour >= 10 && hour < 17) {
    // Harsh sunlit smoggy day
    return {
      tintHex: 0xffffff,
      overlayColor: 0xffe8a3,
      overlayAlpha: 0.03,
      phaseLabel: 'DAY'
    };
  }
  if (hour >= 17 && hour < 20.5) {
    // Magenta / amber dusk
    return {
      tintHex: 0xe6b8ff,
      overlayColor: 0x7b1fa2,
      overlayAlpha: 0.16,
      phaseLabel: 'DUSK'
    };
  }
  // Rainy neon night
  return {
    tintHex: 0xaab8ff,
    overlayColor: 0x090e26,
    overlayAlpha: 0.34,
    phaseLabel: 'NIGHT'
  };
}

export function formatClock(timeMinutes: number): string {
  const total = Math.floor(timeMinutes) % 1440;
  const h = Math.floor(total / 60);
  const m = total % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}
