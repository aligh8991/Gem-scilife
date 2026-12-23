import type { CharacterCustomization } from '../types';

export const DEFAULT_CUSTOMIZATION: CharacterCustomization = {
  skinTone: '#f5c7a3',
  hairColor: '#29f0ff',
  jacketColor: '#f7df38',
  accentColor: '#ff2a85',
  visorColor: '#29f0ff',
  pantsColor: '#28304d',
  hairStyle: 'spikes'
};

export interface ApartmentTheme {
  id: string;
  label: string;
  wallColor: string;
  floorColor: string;
  rugColor: string;
  trimColor: string;
}

export const APARTMENT_THEMES: ApartmentTheme[] = [
  {
    id: 'neon_loft',
    label: 'Neon Loft',
    wallColor: '#333654',
    floorColor: '#3b354f',
    rugColor: '#6e1d49',
    trimColor: '#29f0ff'
  },
  {
    id: 'tokyo_amber',
    label: 'Tokyo Amber',
    wallColor: '#3d3145',
    floorColor: '#4f3a36',
    rugColor: '#9e472b',
    trimColor: '#f7df38'
  },
  {
    id: 'cyber_mint',
    label: 'Cyber Mint',
    wallColor: '#22363d',
    floorColor: '#2a3d42',
    rugColor: '#1f5e5b',
    trimColor: '#4dff79'
  },
  {
    id: 'synth_violet',
    label: 'Synth Violet',
    wallColor: '#2d2445',
    floorColor: '#342c4f',
    rugColor: '#5c2b8a',
    trimColor: '#ff2a85'
  }
];
