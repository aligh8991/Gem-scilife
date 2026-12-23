import { APARTMENT_THEMES, type ApartmentTheme } from '../config/customization';
import type { CharacterCustomization } from '../types';

interface Props {
  open: boolean;
  onClose: () => void;
  customization: CharacterCustomization;
  apartmentThemeId: string;
  onChangeCharacter: (partial: Partial<CharacterCustomization>) => void;
  onChangeApartment: (theme: ApartmentTheme) => void;
}

const HAIR_COLORS = ['#29f0ff', '#ff2a85', '#f7df38', '#4dff79', '#f5f5f5', '#2a1f3d'];
const JACKET_COLORS = ['#f7df38', '#29f0ff', '#ff2a85', '#9b5de5', '#4dff79', '#ff9d2e'];
const SKIN_TONES = ['#f5c7a3', '#e0a984', '#c6865c', '#8f5f42', '#5c3a28'];
const HAIR_STYLES: Array<CharacterCustomization['hairStyle']> = ['spikes', 'bob', 'mohawk'];

export function CustomizerDrawer({
  open,
  onClose,
  customization,
  apartmentThemeId,
  onChangeCharacter,
  onChangeApartment
}: Props) {
  if (!open) return null;

  return (
    <div
      style={{
        position: 'fixed',
        top: 64,
        right: 16,
        width: 280,
        maxHeight: 'calc(100vh - 100px)',
        overflowY: 'auto',
        background: 'rgba(14, 14, 28, 0.94)',
        border: '1px solid #29f0ff',
        borderRadius: 10,
        padding: 14,
        color: '#eef4ff',
        fontFamily: 'system-ui, sans-serif',
        fontSize: 12,
        zIndex: 40,
        boxShadow: '0 8px 28px rgba(0, 0, 0, 0.55)'
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
        <strong style={{ color: '#29f0ff', letterSpacing: 1 }}>CUSTOMIZE</strong>
        <button
          onClick={onClose}
          style={{
            background: 'transparent',
            border: '1px solid #4f5a7a',
            color: '#eef4ff',
            borderRadius: 4,
            padding: '2px 8px',
            cursor: 'pointer'
          }}
        >
          ✕
        </button>
      </div>

      <div style={{ marginBottom: 10 }}>
        <div style={{ color: '#8e9bbd', marginBottom: 4 }}>HAIR STYLE</div>
        <div style={{ display: 'flex', gap: 6 }}>
          {HAIR_STYLES.map((st) => (
            <button
              key={st}
              onClick={() => onChangeCharacter({ hairStyle: st })}
              style={{
                flex: 1,
                padding: '5px 0',
                borderRadius: 5,
                cursor: 'pointer',
                textTransform: 'uppercase',
                fontSize: 10,
                background: customization.hairStyle === st ? '#29f0ff' : '#1f263d',
                color: customization.hairStyle === st ? '#090914' : '#eef4ff',
                border: '1px solid #3d4a73'
              }}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      <div style={{ marginBottom: 10 }}>
        <div style={{ color: '#8e9bbd', marginBottom: 4 }}>HAIR COLOR</div>
        <div style={{ display: 'flex', gap: 6 }}>
          {HAIR_COLORS.map((c) => (
            <button
              key={c}
              onClick={() => onChangeCharacter({ hairColor: c })}
              style={{
                width: 24,
                height: 24,
                borderRadius: '50%',
                background: c,
                cursor: 'pointer',
                border: customization.hairColor === c ? '2px solid #ffffff' : '1px solid #090914'
              }}
            />
          ))}
        </div>
      </div>

      <div style={{ marginBottom: 10 }}>
        <div style={{ color: '#8e9bbd', marginBottom: 4 }}>JACKET COLOR</div>
        <div style={{ display: 'flex', gap: 6 }}>
          {JACKET_COLORS.map((c) => (
            <button
              key={c}
              onClick={() => onChangeCharacter({ jacketColor: c })}
              style={{
                width: 24,
                height: 24,
                borderRadius: '50%',
                background: c,
                cursor: 'pointer',
                border: customization.jacketColor === c ? '2px solid #ffffff' : '1px solid #090914'
              }}
            />
          ))}
        </div>
      </div>

      <div style={{ marginBottom: 12 }}>
        <div style={{ color: '#8e9bbd', marginBottom: 4 }}>SKIN TONE</div>
        <div style={{ display: 'flex', gap: 6 }}>
          {SKIN_TONES.map((c) => (
            <button
              key={c}
              onClick={() => onChangeCharacter({ skinTone: c })}
              style={{
                width: 24,
                height: 24,
                borderRadius: '50%',
                background: c,
                cursor: 'pointer',
                border: customization.skinTone === c ? '2px solid #ffffff' : '1px solid #090914'
              }}
            />
          ))}
        </div>
      </div>

      <div style={{ borderTop: '1px solid #2d3752', paddingTop: 10 }}>
        <div style={{ color: '#8e9bbd', marginBottom: 6 }}>APARTMENT THEME</div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
          {APARTMENT_THEMES.map((t) => (
            <button
              key={t.id}
              onClick={() => onChangeApartment(t)}
              style={{
                padding: '6px 8px',
                borderRadius: 6,
                cursor: 'pointer',
                textAlign: 'left',
                fontSize: 11,
                background: apartmentThemeId === t.id ? '#2a3354' : '#181d30',
                color: '#eef4ff',
                border: apartmentThemeId === t.id ? `1px solid ${t.trimColor}` : '1px solid #303a59'
              }}
            >
              <span
                style={{
                  display: 'inline-block',
                  width: 8,
                  height: 8,
                  borderRadius: 2,
                  background: t.trimColor,
                  marginRight: 6
                }}
              />
              {t.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
