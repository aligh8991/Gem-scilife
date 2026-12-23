import type { GameState, PlaceableFurnitureKind } from '../types';

export interface InventoryDrawerCallbacks {
  onUseSlot: (index: number) => void;
  onToggleBuildMode: () => void;
  onSelectFurniture: (prop: PlaceableFurnitureKind) => void;
}

const PLACEABLE_ITEMS: Array<{ prop: PlaceableFurnitureKind; label: string }> = [
  { prop: 'bed', label: 'Cryo Bed' },
  { prop: 'terminal', label: 'Cyberdeck' },
  { prop: 'fridge', label: 'Synth Fridge' },
  { prop: 'holo_table', label: 'Holo Table' },
  { prop: 'couch', label: 'Holo Couch' },
  { prop: 'cryo_pod', label: 'Cryo Pod' }
];

export class InventoryDrawer {
  public readonly element: HTMLDivElement;
  private isOpen = false;
  private state: GameState | null = null;
  private callbacks: InventoryDrawerCallbacks;

  constructor(callbacks: InventoryDrawerCallbacks) {
    this.callbacks = callbacks;
    this.element = document.createElement('div');
    this.element.className = 'sv-panel sv-scroll-drawer';
    Object.assign(this.element.style, {
      position: 'fixed',
      top: '60px',
      right: '14px',
      width: '296px',
      maxHeight: 'calc(100vh - 180px)',
      overflowY: 'auto',
      padding: '12px',
      zIndex: '46',
      display: 'none',
      pointerEvents: 'auto'
    });
  }

  public toggle(): void {
    this.isOpen = !this.isOpen;
    this.element.style.display = this.isOpen ? 'block' : 'none';
    if (this.isOpen) this.render();
  }

  public close(): void {
    this.isOpen = false;
    this.element.style.display = 'none';
  }

  public sync(state: GameState): void {
    this.state = state;
    if (this.isOpen) this.render();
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
    title.textContent = 'INVENTORY & BUILD';
    Object.assign(title.style, { color: '#29f0ff', fontSize: '11px', letterSpacing: '0.8px' });

    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'sv-btn';
    closeBtn.textContent = '✕';
    closeBtn.addEventListener('click', () => this.close());

    header.append(title, closeBtn);
    this.element.appendChild(header);

    if (!this.state) return;

    // Build mode toggle
    const buildBar = document.createElement('div');
    Object.assign(buildBar.style, { display: 'flex', gap: '6px', marginBottom: '10px' });
    const buildBtn = document.createElement('button');
    buildBtn.type = 'button';
    buildBtn.className = this.state.buildMode ? 'sv-btn sv-btn--pink' : 'sv-btn sv-btn--gold';
    buildBtn.textContent = this.state.buildMode ? 'BUILD MODE: ON (TAP FLOOR)' : 'ENTER BUILD MODE';
    buildBtn.style.flex = '1';
    buildBtn.addEventListener('click', () => this.callbacks.onToggleBuildMode());
    buildBar.appendChild(buildBtn);
    this.element.appendChild(buildBar);

    // Furniture catalog for placement
    const catLabel = document.createElement('div');
    catLabel.textContent = 'PLACEABLE FURNITURE';
    Object.assign(catLabel.style, { color: '#8e9bbd', fontSize: '9px', marginBottom: '5px' });
    this.element.appendChild(catLabel);

    const catGrid = document.createElement('div');
    Object.assign(catGrid.style, {
      display: 'grid',
      gridTemplateColumns: '1fr 1fr',
      gap: '5px',
      marginBottom: '12px'
    });

    for (const item of PLACEABLE_ITEMS) {
      const active = this.state.pendingFurniture === item.prop;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'sv-btn';
      btn.textContent = item.label;
      btn.style.borderColor = active ? '#ff2a85' : '#3d4a73';
      btn.style.color = active ? '#ff2a85' : '#eef4ff';
      btn.addEventListener('click', () => this.callbacks.onSelectFurniture(item.prop));
      catGrid.appendChild(btn);
    }
    this.element.appendChild(catGrid);

    // Inventory slots
    const invLabel = document.createElement('div');
    invLabel.textContent = 'ITEMS (TAP TO USE / PLACE)';
    Object.assign(invLabel.style, { color: '#8e9bbd', fontSize: '9px', marginBottom: '5px' });
    this.element.appendChild(invLabel);

    const list = document.createElement('div');
    Object.assign(list.style, { display: 'flex', flexDirection: 'column', gap: '5px' });

    this.state.inventory.forEach((slot, idx) => {
      const row = document.createElement('button');
      row.type = 'button';
      const selected = idx === this.state!.selectedSlotIndex;
      Object.assign(row.style, {
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: '7px 9px',
        borderRadius: '5px',
        background: selected ? 'rgba(41, 240, 255, 0.16)' : 'rgba(24, 29, 48, 0.92)',
        border: selected ? '1px solid #29f0ff' : '1px solid #3d4a73',
        color: '#eef4ff',
        fontSize: '10px',
        cursor: 'pointer'
      });

      const left = document.createElement('span');
      left.textContent = `${slot.name} ×${slot.count}`;
      const right = document.createElement('span');
      right.textContent = slot.energyRestore > 0 ? `+${slot.energyRestore} EN` : `€$${slot.creditValue}`;
      right.style.color = '#f7df38';

      row.append(left, right);
      row.addEventListener('click', () => this.callbacks.onUseSlot(idx));
      list.appendChild(row);
    });

    this.element.appendChild(list);
  }
}
