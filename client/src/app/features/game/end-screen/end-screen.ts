import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';

/** Score breakdown shown under the result plaque. */
export interface EndStats {
  gems: number;
  turns: number;
  lives: number;
  /** Elapsed run time, formatted as `mm:ss`. */
  time: string;
}

const UI = 'assets/pharaonic/ui';

/**
 * @brief Victory / defeat modal built from the pharaonic HUD asset kit.
 *
 * Uses `lives-panel.png` for the winged header plaque, `slot-wide.png` /
 * `slot-wide-active.png` for the stat plates and action buttons, and sprite
 * icons (`gem.png`, `scroll.png`, `heart-full.png`, `stopwatch.png`,
 * `medallion.png`).
 */
@Component({
  selector: 'app-end-screen',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="end-overlay" role="dialog" aria-modal="true" aria-labelledby="end-title">
      <div class="end-card" [class.end-card--won]="won()">
        <div class="plate">
          <img [src]="ui.plate" alt="" draggable="false" />
          <p class="kicker">{{ won() ? 'The labyrinth yields' : 'The labyrinth claims you' }}</p>
          <h1 id="end-title" class="title">{{ won() ? 'Victory' : 'Defeat' }}</h1>
          <p class="maze">{{ mazeName() }}</p>
        </div>

        <dl class="stats">
          <div class="stat">
            <dt><img [src]="ui.gem" alt="" /> Gems</dt>
            <dd>{{ stats().gems }}</dd>
          </div>
          <div class="stat">
            <dt><img [src]="ui.scroll" alt="" /> Turns</dt>
            <dd>{{ stats().turns }}</dd>
          </div>
          <div class="stat">
            <dt><img [src]="ui.heart" alt="" /> Lives</dt>
            <dd>{{ stats().lives }}</dd>
          </div>
          <div class="stat">
            <dt><img [src]="ui.stopwatch" alt="" /> Time</dt>
            <dd>{{ stats().time }}</dd>
          </div>
          <div class="stat stat--total">
            <dt><img [src]="ui.medallion" alt="" /> Final Score</dt>
            <dd>{{ score() }}</dd>
          </div>
        </dl>

        <div class="actions">
          <button type="button" class="stone-btn stone-btn--primary" (click)="restart.emit()">
            Restart Expedition
          </button>
          <button type="button" class="stone-btn" (click)="mainMenu.emit()">
            Main Menu
          </button>
        </div>
      </div>
    </div>
  `,
  styles: `
    :host {
      font-family: 'Cinzel', Georgia, serif;
    }

    .end-overlay {
      position: fixed;
      inset: 0;
      z-index: 200;
      display: grid;
      place-items: center;
      padding: 1rem;
      background: rgba(6, 4, 2, 0.88);
      backdrop-filter: blur(6px);
      animation: end-fade 0.3s ease-out;
    }

    .end-card {
      width: min(740px, 94vw);
      display: flex;
      flex-direction: column;
      gap: 1.15rem;
      animation: end-rise 0.35s ease-out;
    }

    .plate {
      position: relative;
      container-type: inline-size;
    }

    .plate img {
      display: block;
      width: 100%;
      height: auto;
      filter: drop-shadow(0 12px 24px rgba(0, 0, 0, 0.8));
    }

    .plate p,
    .plate h1 {
      position: absolute;
      left: 9%;
      right: 9%;
      margin: 0;
      text-align: center;
      text-transform: uppercase;
    }

    .kicker {
      top: 34%;
      font-size: 2.1cqw;
      font-weight: 700;
      letter-spacing: 0.24em;
      color: #6b4a22;
    }

    .title {
      top: 42%;
      font-size: 9.2cqw;
      line-height: 1;
      font-weight: 700;
      letter-spacing: 0.18em;
      color: #6b1b11;
      text-shadow: 0 2px 0 rgba(255, 240, 200, 0.35);
    }

    .end-card--won .title {
      color: #3a2310;
      text-shadow: 0 2px 0 rgba(255, 238, 170, 0.55), 0 0 18px rgba(255, 215, 110, 0.55);
    }

    .maze {
      top: 72%;
      font-size: 2.5cqw;
      font-weight: 700;
      letter-spacing: 0.14em;
      color: #3a2310;
    }

    .stats {
      margin: 0;
      display: grid;
      grid-template-columns: repeat(5, minmax(0, 1fr));
      gap: 0.5rem;
    }

    .stat {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 0.35rem;
      padding: 0.25rem 0;
      border: 18px solid transparent;
      border-image: url('/assets/pharaonic/ui/slot-wide.png') 30 fill / 18px stretch;
    }

    .stat dt {
      display: inline-flex;
      align-items: center;
      gap: 0.28rem;
      font-size: 0.64rem;
      font-weight: 700;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      color: #ecd08a;
      white-space: nowrap;
    }

    .stat dt img {
      width: 16px;
      height: 16px;
      object-fit: contain;
    }

    .stat dd {
      margin: 0;
      font-size: 1.55rem;
      font-weight: 700;
      color: #fff;
      font-variant-numeric: tabular-nums;
    }

    .stat--total {
      border-image: url('/assets/pharaonic/ui/slot-wide-active.png') 32 fill / 18px stretch;
    }

    .stat--total dt { color: #5a3a12; }
    .stat--total dd { color: #2c1a08; }

    .actions {
      display: flex;
      flex-wrap: wrap;
      justify-content: center;
      gap: 0.85rem;
    }

    .stone-btn {
      min-width: 220px;
      cursor: pointer;
      background: none;
      color: #f4e6bd;
      border: 20px solid transparent;
      border-image: url('/assets/pharaonic/ui/slot-wide.png') 30 fill / 20px stretch;
      padding: 0.15rem 0.75rem;
      font: 700 0.95rem/1.1 'Cinzel', Georgia, serif;
      letter-spacing: 0.14em;
      text-transform: uppercase;
      transition: transform 0.12s ease;
    }

    .stone-btn:hover,
    .stone-btn:focus-visible,
    .stone-btn--primary {
      border-image: url('/assets/pharaonic/ui/slot-wide-active.png') 32 fill / 20px stretch;
      color: #2c1a08;
      outline: none;
    }

    .stone-btn:hover { transform: translateY(-2px); }

    @keyframes end-fade { from { opacity: 0; } to { opacity: 1; } }
    @keyframes end-rise { from { transform: translateY(20px); opacity: 0; } to { transform: none; opacity: 1; } }

    @media (max-width: 540px) {
      .stats { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    }
  `,
})
export class EndScreen {
  readonly status = input.required<string>();
  readonly score = input.required<number>();
  readonly mazeName = input('The Catacombs of Kom el-Shoqafa');
  readonly stats = input<EndStats>({ gems: 0, turns: 0, lives: 0, time: '00:00' });

  readonly restart = output<void>();
  readonly mainMenu = output<void>();

  protected readonly won = computed(() => this.status() === 'WON');
  protected readonly ui = {
    plate: `${UI}/lives-panel.png`,
    gem: `${UI}/gem.png`,
    scroll: `${UI}/scroll.png`,
    heart: `${UI}/heart-full.png`,
    medallion: `${UI}/medallion.png`,
    stopwatch: `${UI}/stopwatch.png`,
  } as const;
}
