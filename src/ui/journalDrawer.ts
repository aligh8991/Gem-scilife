import type { GameState } from '../types';

export interface JournalDrawerCallbacks {
  onSave: () => void;
  onLoad: () => void;
  onReset: () => void;
}

export class JournalDrawer {
  public readonly element: HTMLDivElement;
  private isOpen = false;
  private state: GameState | null = null;
  private callbacks: JournalDrawerCallbacks;

  constructor(callbacks: JournalDrawerCallbacks) {
    this.callbacks = callbacks;
    this.element = document.createElement('div');
    this.element.className = 'sv-panel sv-journal-drawer';
    Object.assign(this.element.style, {
      position: 'fixed',
      top: '60px',
      right: '14px',
      width: '286px',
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
    title.textContent = 'GIGS & SAVE';
    Object.assign(title.style, { color: '#f7df38', fontSize: '11px', letterSpacing: '0.8px' });

    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'sv-btn';
    closeBtn.textContent = '✕';
    closeBtn.addEventListener('click', () => this.close());

    header.append(title, closeBtn);
    this.element.appendChild(header);

    const actions = document.createElement('div');
    Object.assign(actions.style, { display: 'flex', gap: '6px', marginBottom: '10px' });

    const saveBtn = document.createElement('button');
    saveBtn.type = 'button';
    saveBtn.className = 'sv-btn sv-btn--gold';
    saveBtn.textContent = 'SAVE';
    saveBtn.style.flex = '1';
    saveBtn.addEventListener('click', () => this.callbacks.onSave());

    const loadBtn = document.createElement('button');
    loadBtn.type = 'button';
    loadBtn.className = 'sv-btn';
    loadBtn.textContent = 'LOAD';
    loadBtn.style.flex = '1';
    loadBtn.addEventListener('click', () => this.callbacks.onLoad());

    const resetBtn = document.createElement('button');
    resetBtn.type = 'button';
    resetBtn.className = 'sv-btn sv-btn--pink';
    resetBtn.textContent = 'RESET';
    resetBtn.addEventListener('click', () => this.callbacks.onReset());

    actions.append(saveBtn, loadBtn, resetBtn);
    this.element.appendChild(actions);

    if (!this.state) return;

    const meta = document.createElement('div');
    meta.textContent = `Gigs: ${this.state.gigsCompleted} • Saved: ${this.state.lastSavedLabel ?? 'Never'}`;
    Object.assign(meta.style, { color: '#9fb0d4', fontSize: '9px', marginBottom: '8px' });
    this.element.appendChild(meta);

    const list = document.createElement('div');
    Object.assign(list.style, { display: 'flex', flexDirection: 'column', gap: '6px' });

    for (const q of this.state.quests) {
      const row = document.createElement('div');
      Object.assign(row.style, {
        padding: '7px 9px',
        borderRadius: '5px',
        background: q.completed ? 'rgba(77, 255, 121, 0.12)' : 'rgba(24, 29, 48, 0.9)',
        border: q.completed ? '1px solid #4dff79' : '1px solid #3d4a73',
        fontSize: '10px',
        display: 'flex',
        justifyContent: 'space-between',
        gap: '8px'
      });

      const label = document.createElement('span');
      label.textContent = `${q.completed ? '✓ ' : '• '}${q.title}`;
      const reward = document.createElement('span');
      reward.textContent = `+€$${q.rewardCredits}`;
      reward.style.color = '#f7df38';
      reward.style.whiteSpace = 'nowrap';

      row.append(label, reward);
      list.appendChild(row);
    }

    this.element.appendChild(list);
  }
}
