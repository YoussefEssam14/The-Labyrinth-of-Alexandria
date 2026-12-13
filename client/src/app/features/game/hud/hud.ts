import { ChangeDetectionStrategy, Component, computed, input, output, signal } from '@angular/core';
import { MazeTheme } from '../../../core/assets/sprite.types';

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
    <header class="hud-bar" [attr.data-theme]="theme()" aria-label="Game status">
      <!-- Left: Nostalgic Gem Counter Cartridge -->
      <div class="hud-stats" [class.is-hurt]="hurt()" [class.is-gem-flash]="gemFlash()">
        <div class="stat" role="group" aria-label="Gems collected">
          <span class="rivet rivet--tl" aria-hidden="true"></span>
          <span class="rivet rivet--br" aria-hidden="true"></span>
          <img class="stat-icon" [src]="gemIcon()" alt="" draggable="false" />
          <span class="stat-text">
            <span class="stat-lbl">GEMS</span>
            <strong>{{ gemsCollected() }}</strong>
          </span>
        </div>
      </div>

      <!-- Center: Nostalgic Carved Brass & Parchment Plaque -->
      <div class="name-plaque">
        <span class="plaque-corner plaque-corner--l" aria-hidden="true"></span>
        <span class="plaque-corner plaque-corner--r" aria-hidden="true"></span>
        <div class="plaque-inner">
          <h1 class="maze-title">{{ mazeTitle() }}</h1>
          <div class="turn-box" aria-label="Turn number">
            <span class="turn-lbl">TURN</span>
            <strong>{{ turn() }}</strong>
          </div>
        </div>
      </div>

      <!-- Right: Tactile Retro Brass Action Buttons -->
      <div class="hud-actions">
        <button
          type="button"
          class="sq-btn"
          [class.sq-btn--active]="copied()"
          [disabled]="!gameId()"
          aria-label="Copy game ID"
          [title]="gameId() ? 'Copy Game ID: ' + gameId() : 'Game ID unavailable'"
          (click)="copyGameId()"
        >
          {{ copied() ? 'COPIED!' : 'COPY ID' }}
        </button>
        <button
          type="button"
          class="sq-btn"
          [class.sq-btn--active]="sfxEnabled()"
          [attr.aria-label]="sfxEnabled() ? 'Mute sound' : 'Unmute sound'"
          [title]="sfxEnabled() ? 'Sound On' : 'Sound Off'"
          (click)="toggleSfx.emit()"
        >
          <span class="btn-led" aria-hidden="true"></span>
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
      font-family: 'Palatino Linotype', 'Book Antiqua', Palatino, Georgia, serif;
      color: #f6e4b8;
      user-select: none;
    }

    .hud-bar {
      --hud-accent: #c99738;
      --hud-accent-hi: #f2cf66;
      --hud-accent-lo: #6e4e18;
      --hud-bg-top: #141c2e;
      --hud-bg-bot: #0a0f1a;
      --hud-text: #f9e6b3;
      --hud-led: #38e8d8;
      --hud-glow: rgba(56, 232, 216, 0.22);

      display: grid;
      grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr);
      align-items: center;
      gap: clamp(0.4rem, 1vw, 0.9rem);
    }

    .hud-bar[data-theme='alexandria'] {
      --hud-accent: #b88a44;
      --hud-accent-hi: #e8be72;
      --hud-accent-lo: #5c421c;
      --hud-bg-top: #182224;
      --hud-bg-bot: #0c1214;
      --hud-text: #faebcb;
      --hud-led: #4ef2c8;
      --hud-glow: rgba(78, 242, 200, 0.22);
    }

    .hud-bar[data-theme='greek'] {
      --hud-accent: #a69554;
      --hud-accent-hi: #e3ca78;
      --hud-accent-lo: #4d4524;
      --hud-bg-top: #1c2026;
      --hud-bg-bot: #0e1115;
      --hud-text: #f4f1e4;
      --hud-led: #6ce5ff;
      --hud-glow: rgba(108, 229, 255, 0.22);
    }

    .hud-bar[data-theme='wwi'] {
      --hud-accent: #9c6b3b;
      --hud-accent-hi: #d49758;
      --hud-accent-lo: #4a3016;
      --hud-bg-top: #1f2118;
      --hud-bg-bot: #10120c;
      --hud-text: #e6dac2;
      --hud-led: #ffb048;
      --hud-glow: rgba(255, 176, 72, 0.22);
    }

    /* ---- Nostalgic Gem Reliquary ---- */
    .hud-stats {
      justify-self: start;
      display: flex;
      align-items: center;
      gap: clamp(0.4rem, 0.9vw, 0.7rem);
      min-width: 0;
    }

    .stat {
      position: relative;
      display: flex;
      align-items: center;
      gap: 0.6rem;
      padding: 0.36rem 0.95rem 0.36rem 0.65rem;
      background:
        radial-gradient(circle at 22% 50%, var(--hud-glow), transparent 60%),
        repeating-linear-gradient(
          0deg,
          rgba(255, 220, 140, 0.03) 0px,
          rgba(255, 220, 140, 0.03) 1px,
          transparent 1px,
          transparent 3px
        ),
        linear-gradient(180deg, var(--hud-bg-top) 0%, var(--hud-bg-bot) 100%);
      border: 2px solid var(--hud-accent);
      border-top-color: var(--hud-accent-hi);
      border-left-color: var(--hud-accent);
      border-bottom-color: var(--hud-accent-lo);
      border-right-color: var(--hud-accent-lo);
      border-radius: 6px;
      box-shadow:
        inset 0 2px 6px rgba(0, 0, 0, 0.78),
        inset 0 1px 0 rgba(255, 240, 190, 0.14),
        0 0 0 1px #100904,
        0 6px 14px rgba(0, 0, 0, 0.7);
    }

    .rivet {
      position: absolute;
      width: 5px;
      height: 5px;
      border-radius: 50%;
      background: radial-gradient(circle at 35% 35%, #ffe6a8, #7d571e 75%);
      box-shadow: 0 1px 1px rgba(0, 0, 0, 0.85);
      pointer-events: none;
    }
    .rivet--tl {
      top: 3px;
      left: 3px;
    }
    .rivet--br {
      bottom: 3px;
      right: 3px;
    }

    .stat-icon {
      width: 1.75rem;
      height: 1.75rem;
      object-fit: contain;
      filter: drop-shadow(0 0 6px rgba(120, 235, 255, 0.45))
        drop-shadow(0 2px 3px rgba(0, 0, 0, 0.8));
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
      letter-spacing: 0.18em;
      color: #c8a464;
      text-shadow: 0 1px 1px #000;
    }

    .stat-text strong {
      font-family: 'Courier New', 'Lucida Console', monospace;
      font-size: 1.08rem;
      color: #fff3d0;
      font-variant-numeric: tabular-nums;
      text-shadow:
        0 1px 0 #3a230b,
        0 2px 4px rgba(0, 0, 0, 0.9);
    }

    /* ---- Nostalgic Carved Brass & Parchment Plaque ---- */
    .name-plaque {
      position: relative;
      justify-self: center;
      width: clamp(250px, 34vw, 440px);
      padding: 3px;
      background: linear-gradient(
        180deg,
        var(--hud-accent-hi) 0%,
        var(--hud-accent) 48%,
        var(--hud-accent-lo) 100%
      );
      border-radius: 6px;
      box-shadow:
        0 0 0 1px #140c05,
        0 6px 18px rgba(0, 0, 0, 0.78),
        inset 0 1px 0 rgba(255, 244, 200, 0.5);
    }

    .plaque-corner {
      position: absolute;
      top: 50%;
      width: 10px;
      height: 10px;
      transform: translateY(-50%) rotate(45deg);
      background: linear-gradient(135deg, #ffe59e, #8a6223);
      border: 1px solid #2b1a09;
      box-shadow: 0 1px 3px rgba(0, 0, 0, 0.7);
      z-index: 2;
      pointer-events: none;
    }
    .plaque-corner--l {
      left: -5px;
    }
    .plaque-corner--r {
      right: -5px;
    }

    .plaque-inner {
      position: relative;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 0.75rem;
      padding: 0.42rem 1rem;
      background:
        radial-gradient(ellipse at 50% 0%, var(--hud-glow), transparent 72%),
        repeating-linear-gradient(
          90deg,
          rgba(255, 255, 255, 0.015) 0px,
          rgba(255, 255, 255, 0.015) 1px,
          transparent 1px,
          transparent 4px
        ),
        linear-gradient(180deg, var(--hud-bg-top) 0%, var(--hud-bg-bot) 100%);
      border: 1px solid var(--hud-accent-lo);
      border-radius: 4px;
      box-shadow:
        inset 0 2px 8px rgba(0, 0, 0, 0.85),
        inset 0 1px 0 rgba(255, 238, 190, 0.12);
    }

    .maze-title {
      margin: 0;
      flex: 1;
      min-width: 0;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
      font-size: clamp(0.76rem, 1.25vw, 1.02rem);
      font-weight: 700;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      color: var(--hud-text);
      text-shadow:
        0 1px 0 #120903,
        0 0 10px var(--hud-glow);
    }

    .turn-box {
      display: flex;
      align-items: baseline;
      gap: 0.35rem;
      padding: 0.18rem 0.55rem;
      background: rgba(10, 6, 3, 0.72);
      border: 1px solid #755625;
      border-radius: 4px;
      box-shadow: inset 0 1px 4px rgba(0, 0, 0, 0.85);
      flex-shrink: 0;
    }

    .turn-lbl {
      font-size: 0.54rem;
      font-weight: 700;
      letter-spacing: 0.14em;
      color: #b99555;
    }

    .turn-box strong {
      font-family: 'Courier New', 'Lucida Console', monospace;
      font-size: 0.92rem;
      color: #ffe8a8;
      font-variant-numeric: tabular-nums;
      text-shadow: 0 1px 2px #000;
    }

    /* ---- Tactile Retro Brass Action Buttons ---- */
    .hud-actions {
      justify-self: end;
      display: flex;
      align-items: center;
      gap: 0.45rem;
    }

    .sq-btn {
      position: relative;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 0.32rem;
      min-width: 48px;
      height: 38px;
      padding: 0 0.68rem;
      background: linear-gradient(180deg, var(--hud-bg-top) 0%, var(--hud-bg-bot) 100%);
      border: 2px solid var(--hud-accent);
      border-top-color: var(--hud-accent-hi);
      border-left-color: var(--hud-accent);
      border-bottom-color: var(--hud-accent-lo);
      border-right-color: var(--hud-accent-lo);
      border-radius: 5px;
      color: var(--hud-text);
      font:
        700 0.72rem/1 'Courier New',
        'Lucida Console',
        monospace;
      letter-spacing: 0.08em;
      cursor: pointer;
      box-shadow:
        0 3px 0 #0d0804,
        0 5px 10px rgba(0, 0, 0, 0.65),
        inset 0 1px 0 rgba(255, 232, 170, 0.2);
      transition:
        transform 0.08s ease,
        box-shadow 0.08s ease,
        filter 0.12s ease;
    }

    .btn-led {
      width: 6px;
      height: 6px;
      border-radius: 50%;
      background: #4b3822;
      box-shadow: inset 0 1px 1px rgba(0, 0, 0, 0.8);
    }

    .sq-btn--active .btn-led {
      background: var(--hud-led);
      box-shadow:
        0 0 6px var(--hud-led),
        inset 0 -1px 1px rgba(0, 0, 0, 0.4);
    }

    .sq-btn--active,
    .sq-btn:hover {
      background: linear-gradient(180deg, #52361b 0%, #2b1b0c 100%);
      border-top-color: #f3cc73;
      color: #fff2cc;
    }

    .sq-btn:hover {
      transform: translateY(-1px);
      box-shadow:
        0 4px 0 #0d0804,
        0 7px 14px rgba(0, 0, 0, 0.75),
        inset 0 1px 0 rgba(255, 240, 190, 0.32);
    }

    .sq-btn:active {
      transform: translateY(2px);
      box-shadow:
        0 1px 0 #0d0804,
        0 2px 4px rgba(0, 0, 0, 0.6),
        inset 0 2px 4px rgba(0, 0, 0, 0.6);
    }

    .is-hurt {
      animation: hud-shake 0.36s ease;
    }
    .is-gem-flash {
      animation: hud-pop 0.36s ease;
    }

    @keyframes hud-shake {
      0%,
      100% {
        transform: translateX(0);
      }
      25% {
        transform: translateX(-4px);
      }
      75% {
        transform: translateX(4px);
      }
    }

    @keyframes hud-pop {
      0%,
      100% {
        transform: scale(1);
      }
      50% {
        transform: scale(1.03);
      }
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
  readonly theme = input<MazeTheme>('pharaonic');
  readonly gameId = input<string>('');
  readonly mazeTitle = input.required<string>();
  readonly turn = input.required<number>();
  readonly gemsCollected = input.required<number>();
  readonly hurt = input<boolean>(false);
  readonly gemFlash = input<boolean>(false);
  readonly sfxEnabled = input<boolean>(true);

  readonly toggleSfx = output<void>();
  readonly togglePause = output<void>();

  protected readonly copied = signal(false);

  protected copyGameId(): void {
    const id = this.gameId();
    if (!id || !navigator.clipboard) return;
    navigator.clipboard.writeText(id).then(() => {
      this.copied.set(true);
      setTimeout(() => this.copied.set(false), 1500);
    });
  }

  protected readonly gemIcon = computed(() => `assets/themes/${this.theme()}/board/gem.png`);

  protected readonly ui = {
    namePanel: `${UI}/name-panel.png`,
    gemIcon: `${UI}/gem.png`,
  } as const;
}
