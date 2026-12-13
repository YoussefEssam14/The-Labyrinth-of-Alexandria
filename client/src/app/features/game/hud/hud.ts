import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';

const UI = 'assets/pharaonic/ui';

/**
 * @brief Top HUD with just the run's gem count.
 *
 * The old carved stat plaque duplicated information already shown elsewhere
 * (lives on the heart plaque, difficulty in the footer), so the gameplay view
 * keeps only the one number the player watches while moving.
 */
@Component({
  selector: 'app-hud',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <header class="hud-bar" aria-label="Game status">
      <!-- Left: the only live stat worth watching during a run. -->
      <div class="hud-stats" [class.is-hurt]="hurt()" [class.is-gem-flash]="gemFlash()">
        <div class="stat" role="group" aria-label="Gems collected">
          <img class="stat-icon" [src]="ui.gemIcon" alt="" draggable="false" />
          <span class="stat-text">
            <span class="stat-lbl">GEMS</span>
            <strong>{{ gemsCollected() }}</strong>
          </span>
        </div>
      </div>

      <!-- Center: Maze Name & Turn Plaque (aspect 1592 / 294) -->
      <div class="name-plaque">
        <img class="plaque-bg" [src]="ui.namePanel" alt="" draggable="false" />
        <h1 class="maze-title">{{ mazeTitle() }}</h1>
        <div class="turn-box" aria-label="Turn number">
          <span>TURN: <strong>{{ turn() }}</strong></span>
        </div>
      </div>

      <!-- Right: Carved Square Action Buttons -->
      <div class="hud-actions">
        <button
          type="button"
          class="sq-btn"
          [class.sq-btn--active]="sfxEnabled()"
          [attr.aria-label]="sfxEnabled() ? 'Mute sound' : 'Unmute sound'"
          [title]="sfxEnabled() ? 'Sound On' : 'Sound Off'"
          (click)="toggleSfx.emit()"
        >
          {{ sfxEnabled() ? 'SFX' : 'MUTE' }}
        </button>
        <button
          type="button"
          class="sq-btn sq-btn--active"
          aria-label="Pause game"
          title="Pause (P / Esc)"
          (click)="togglePause.emit()"
        >
          II
        </button>
      </div>
    </header>
  `,
  styles: `
    :host {
      display: block;
      width: 100%;
      font-family: 'Cinzel', Georgia, serif;
      color: #f6e4b8;
      user-select: none;
    }

    .hud-bar {
      display: grid;
      grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr);
      align-items: center;
      gap: clamp(0.4rem, 1vw, 0.9rem);
    }

    /* ---- Compact stats ---- */
    .hud-stats {
      justify-self: start;
      display: flex;
      align-items: center;
      gap: clamp(0.4rem, 0.9vw, 0.7rem);
      min-width: 0;
    }

    .stat {
      display: flex;
      align-items: center;
      gap: 0.5rem;
      padding: 0.26rem 0.72rem 0.26rem 0.5rem;
      background: rgba(16, 11, 6, 0.58);
      border: 1px solid rgba(226, 182, 90, 0.42);
      border-radius: 6px;
      box-shadow:
        inset 0 1px 0 rgba(255, 225, 150, 0.12),
        0 4px 12px rgba(0, 0, 0, 0.45);
      backdrop-filter: blur(3px);
    }

    .stat-icon {
      width: 1.75rem;
      height: 1.75rem;
      object-fit: contain;
      filter: drop-shadow(0 2px 3px rgba(0, 0, 0, 0.65));
    }

    .stat-text {
      display: flex;
      flex-direction: column;
      gap: 1px;
      line-height: 1.05;
    }

    .stat-lbl {
      font-size: 0.52rem;
      font-weight: 700;
      letter-spacing: 0.16em;
      color: #b99a63;
    }

    .stat-text strong {
      font-size: 0.98rem;
      color: #fff3d0;
      font-variant-numeric: tabular-nums;
      text-shadow: 0 1px 2px rgba(0, 0, 0, 0.85);
    }

    /* ---- Maze Name & Turn Plaque ---- */
    .name-plaque {
      position: relative;
      container-type: inline-size;
      justify-self: center;
      width: clamp(260px, 32vw, 430px);
    }

    .plaque-bg {
      display: block;
      width: 100%;
      height: auto;
      filter: drop-shadow(0 6px 14px rgba(0, 0, 0, 0.7));
      pointer-events: none;
    }

    .maze-title {
      position: absolute;
      left: 15%;
      right: 34%;
      top: 18%;
      bottom: 18%;
      margin: 0;
      display: grid;
      place-items: center;
      text-align: center;
      font-size: 3.4cqw;
      line-height: 1.15;
      letter-spacing: 0.06em;
      text-transform: uppercase;
      color: #2f1b0a;
      text-shadow: 0 1px 0 rgba(255, 240, 200, 0.45);
    }

    .turn-box {
      position: absolute;
      right: 11%;
      top: 30%;
      width: 19%;
      height: 40%;
      display: grid;
      place-items: center;
      font-size: 3.2cqw;
      font-weight: 700;
      color: #f6d57f;
      text-shadow: 0 1px 2px rgba(0, 0, 0, 0.85);
    }

    .turn-box strong {
      color: #fff;
      font-variant-numeric: tabular-nums;
    }

    /* ---- Action Buttons ---- */
    .hud-actions {
      justify-self: end;
      display: flex;
      align-items: center;
      gap: 0.45rem;
    }

    .sq-btn {
      min-width: 48px;
      height: 46px;
      padding: 0 0.55rem;
      background: none;
      border: 14px solid transparent;
      border-image: url('/assets/pharaonic/ui/slot-square.png') 28 fill / 14px stretch;
      color: #f4e4bc;
      font: 700 0.72rem/1 'Cinzel', Georgia, serif;
      letter-spacing: 0.08em;
      cursor: pointer;
      filter: drop-shadow(0 4px 8px rgba(0, 0, 0, 0.65));
      transition: transform 0.12s ease, filter 0.12s ease;
    }

    .sq-btn--active,
    .sq-btn:hover {
      border-image: url('/assets/pharaonic/ui/slot-square-active.png') 30 fill / 14px stretch;
      color: #2b1808;
    }

    .sq-btn:hover {
      transform: translateY(-1px);
    }

    .is-hurt { animation: hud-shake 0.36s ease; }
    .is-gem-flash { animation: hud-pop 0.36s ease; }

    @keyframes hud-shake {
      0%, 100% { transform: translateX(0); }
      25% { transform: translateX(-4px); }
      75% { transform: translateX(4px); }
    }

    @keyframes hud-pop {
      0%, 100% { transform: scale(1); }
      50% { transform: scale(1.03); }
    }

    @media (max-width: 980px) {
      .name-plaque {
        width: clamp(180px, 38vw, 300px);
      }
    }

    @media (max-width: 640px) {
      .hud-bar {
        grid-template-columns: 1fr auto;
        row-gap: 0.25rem;
      }
      .name-plaque {
        grid-column: 1 / -1;
        grid-row: 2;
        width: min(290px, 86vw);
      }
    }

    @media (max-width: 560px) {
      .stat-lbl {
        display: none;
      }
      .stat {
        padding-right: 0.55rem;
      }
    }
  `,
})
export class Hud {
  readonly mazeTitle = input.required<string>();
  readonly turn = input.required<number>();
  readonly gemsCollected = input.required<number>();
  readonly hurt = input<boolean>(false);
  readonly gemFlash = input<boolean>(false);
  readonly sfxEnabled = input<boolean>(true);

  readonly toggleSfx = output<void>();
  readonly togglePause = output<void>();

  protected readonly ui = {
    namePanel: `${UI}/name-panel.png`,
    gemIcon: `${UI}/gem.png`,
  } as const;
}
