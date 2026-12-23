import { APARTMENT_THEMES, type ApartmentTheme } from '../config/customization';
import type { CharacterCustomization } from '../types';

export interface CustomizerDrawerOptions {
  customization: CharacterCustomization;
  apartmentThemeId: string;
  onChangeCharacter: (partial: Partial<CharacterCustomization>) => void;
  onChangeApartment: (theme: ApartmentTheme) => void;
}

const HAIR_COLORS = ['#29f0ff', '#ff2a85', '#f7df38', '#4dff79', '#f5f5f5', '#2a1f3d'];
const JACKET_COLORS = ['#f7df38', '#29f0ff', '#ff2a85', '#9b5de5', '#4dff79', '#ff9d2e'];
const SKIN_TONES = ['#f5c7a3', '#e0a984', '#c6865c', '#8f5f42', '#5c3a28'];
const HAIR_STYLES: Array<CharacterCustomization['hairStyle']> = ['spikes', 'bob', 'mohawk'];

export class CustomizerDrawer {
  public readonly element: HTMLDivElement;
  private isOpen = false;
  private customization: CharacterCustomization;
  private apartmentThemeId: string;
  private onChangeCharacter: (partial: Partial<CharacterCustomization>) => void;
  private onChangeApartment: (theme: ApartmentTheme) => void;

  constructor(options: CustomizerDrawerOptions) {
    this.customization = { ...options.customization };
    this.apartmentThemeId = options.apartmentThemeId;
    this.onChangeCharacter = options.onChangeCharacter;
    this.onChangeApartment = options.onChangeApartment;

    this.element = document.createElement('div');
    this.element.className = 'neon-customizer-drawer';
    Object.assign(this.element.style, {
      position: 'fixed',
      top: '64px',
      right: '16px',
      width: '280px',
      maxHeight: 'calc(100vh - 100px)',
      overflowY: 'auto',
      background: 'rgba(14, 14, 28, 0.94)',
      border: '1px solid #29f0ff',
      borderRadius: '10px',
      padding: '14px',
      color: '#eef4ff',
      fontFamily: 'system-ui, sans-serif',
      fontSize: '12px',
      zIndex: '40',
      boxShadow: '0 8px 28px rgba(0, 0, 0, 0.55)',
      display: 'none'
    });

    this.render();
  }

  public open(): void {
    this.isOpen = true;
    this.element.style.display = 'block';
    this.render();
  }

  public close(): void {
    this.isOpen = false;
    this.element.style.display = 'none';
  }

  public toggle(): void {
    if (this.isOpen) {
      this.close();
    } else {
      this.open();
    }
  }

  public sync(customization: CharacterCustomization, apartmentThemeId: string): void {
    this.customization = { ...customization };
    this.apartmentThemeId = apartmentThemeId;
    if (this.isOpen) {
      this.render();
    }
  }

  public destroy(): void {
    this.element.remove();
  }

  private createSectionLabel(text: string): HTMLDivElement {
    const label = document.createElement('div');
    label.textContent = text;
    Object.assign(label.style, {
      color: '#8e9bbd',
      marginBottom: '4px',
      fontSize: '10px',
      letterSpacing: '0.8px'
    });
    return label;
  }

  private createSwatchRow(
    colors: string[],
    selected: string,
    onSelect: (color: string) => void
  ): HTMLDivElement {
    const row = document.createElement('div');
    Object.assign(row.style, {
      display: 'flex',
      gap: '6px',
      flexWrap: 'wrap'
    });

    for (const color of colors) {
      const btn = document.createElement('button');
      btn.type = 'button';
      Object.assign(btn.style, {
        width: '24px',
        height: '24px',
        borderRadius: '50%',
        background: color,
        cursor: 'pointer',
        border: selected === color ? '2px solid #ffffff' : '1px solid #090914'
      });
      btn.addEventListener('click', () => onSelect(color));
      row.appendChild(btn);
    }

    return row;
  }

  private render(): void {
    this.element.replaceChildren();

    const header = document.createElement('div');
    Object.assign(header.style, {
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: '10px'
    });

    const title = document.createElement('strong');
    title.textContent = 'CUSTOMIZE';
    Object.assign(title.style, {
      color: '#29f0ff',
      letterSpacing: '1px'
    });

    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.textContent = '✕';
    Object.assign(closeBtn.style, {
      background: 'transparent',
      border: '1px solid #4f5a7a',
      color: '#eef4ff',
      borderRadius: '4px',
      padding: '2px 8px',
      cursor: 'pointer'
    });
    closeBtn.addEventListener('click', () => this.close());

    header.append(title, closeBtn);
    this.element.appendChild(header);

    // Hair style
    const styleSection = document.createElement('div');
    styleSection.style.marginBottom = '10px';
    styleSection.appendChild(this.createSectionLabel('HAIR STYLE'));

    const styleRow = document.createElement('div');
    Object.assign(styleRow.style, { display: 'flex', gap: '6px' });
    for (const style of HAIR_STYLES) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.textContent = style.toUpperCase();
      const active = this.customization.hairStyle === style;
      Object.assign(btn.style, {
        flex: '1',
        padding: '5px 0',
        borderRadius: '5px',
        cursor: 'pointer',
        fontSize: '10px',
        background: active ? '#29f0ff' : '#1f263d',
        color: active ? '#090914' : '#eef4ff',
        border: '1px solid #3d4a73'
      });
      btn.addEventListener('click', () => {
        this.customization = { ...this.customization, hairStyle: style };
        this.onChangeCharacter({ hairStyle: style });
        this.render();
      });
      styleRow.appendChild(btn);
    }
    styleSection.appendChild(styleRow);
    this.element.appendChild(styleSection);

    // Hair color
    const hairSection = document.createElement('div');
    hairSection.style.marginBottom = '10px';
    hairSection.appendChild(this.createSectionLabel('HAIR COLOR'));
    hairSection.appendChild(
      this.createSwatchRow(HAIR_COLORS, this.customization.hairColor, (hairColor) => {
        this.customization = { ...this.customization, hairColor };
        this.onChangeCharacter({ hairColor });
        this.render();
      })
    );
    this.element.appendChild(hairSection);

    // Jacket color
    const jacketSection = document.createElement('div');
    jacketSection.style.marginBottom = '10px';
    jacketSection.appendChild(this.createSectionLabel('JACKET COLOR'));
    jacketSection.appendChild(
      this.createSwatchRow(JACKET_COLORS, this.customization.jacketColor, (jacketColor) => {
        this.customization = { ...this.customization, jacketColor };
        this.onChangeCharacter({ jacketColor });
        this.render();
      })
    );
    this.element.appendChild(jacketSection);

    // Skin tone
    const skinSection = document.createElement('div');
    skinSection.style.marginBottom = '12px';
    skinSection.appendChild(this.createSectionLabel('SKIN TONE'));
    skinSection.appendChild(
      this.createSwatchRow(SKIN_TONES, this.customization.skinTone, (skinTone) => {
        this.customization = { ...this.customization, skinTone };
        this.onChangeCharacter({ skinTone });
        this.render();
      })
    );
    this.element.appendChild(skinSection);

    // Apartment theme
    const aptSection = document.createElement('div');
    Object.assign(aptSection.style, {
      borderTop: '1px solid #2d3752',
      paddingTop: '10px'
    });
    aptSection.appendChild(this.createSectionLabel('APARTMENT THEME'));

    const grid = document.createElement('div');
    Object.assign(grid.style, {
      display: 'grid',
      gridTemplateColumns: '1fr 1fr',
      gap: '6px'
    });

    for (const theme of APARTMENT_THEMES) {
      const btn = document.createElement('button');
      btn.type = 'button';
      const active = this.apartmentThemeId === theme.id;
      Object.assign(btn.style, {
        padding: '6px 8px',
        borderRadius: '6px',
        cursor: 'pointer',
        textAlign: 'left',
        fontSize: '11px',
        background: active ? '#2a3354' : '#181d30',
        color: '#eef4ff',
        border: active ? `1px solid ${theme.trimColor}` : '1px solid #303a59',
        display: 'flex',
        alignItems: 'center',
        gap: '6px'
      });

      const dot = document.createElement('span');
      Object.assign(dot.style, {
        display: 'inline-block',
        width: '8px',
        height: '8px',
        borderRadius: '2px',
        background: theme.trimColor,
        flexShrink: '0'
      });

      const text = document.createElement('span');
      text.textContent = theme.label;

      btn.append(dot, text);
      btn.addEventListener('click', () => {
        this.apartmentThemeId = theme.id;
        this.onChangeApartment(theme);
        this.render();
      });
      grid.appendChild(btn);
    }

    aptSection.appendChild(grid);
    this.element.appendChild(aptSection);
  }
}
