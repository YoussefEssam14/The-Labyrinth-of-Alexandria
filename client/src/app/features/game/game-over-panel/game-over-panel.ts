import { Component, computed, inject, input, output } from '@angular/core';

import { SpriteAtlasService } from '../../../core/assets/sprite-atlas.service';
import { MazeTheme } from '../../../core/assets/sprite.types';
import { AudioService } from '../../../core/audio/audio.service';
import { GameStatus, Score } from '../../../shared/models';

const THEME_ROW_INDEX: Record<MazeTheme, number> = {
  pharaonic: 0,
  greek: 1,
  alexandria: 2,
  wwi: 3,
};

/**
 * Formats an elapsed duration sent by the server (numeric seconds or ISO-8601
 * `java.time.Duration` string such as `"PT1M12.4S"`).
 */
function formatElapsed(raw: unknown): string {
  if (typeof raw === 'number' && Number.isFinite(raw)) {
    return `${Math.round(raw)}s`;
  }
  if (typeof raw === 'string') {
    const match = /^PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+(?:\.\d+)?)S)?$/i.exec(raw.trim());
    if (match) {
      const hours = Number(match[1] ?? 0);
      const minutes = Number(match[2] ?? 0);
      const seconds = Math.round(Number(match[3] ?? 0));
      const totalMinutes = hours * 60 + minutes;
      return totalMinutes > 0 ? `${totalMinutes}m ${seconds}s` : `${seconds}s`;
    }
    return raw;
  }
  return '0s';
}

/**
 * @brief Themed Win/Loss overlay panel for finished game sessions.
 *
 * Renders the matching victory or defeat banner from
 * `all-themes-win-lose.png` based on the active maze theme in
 * {@link SpriteAtlasService}, displays the final score breakdown, and emits
 * `restart` or `exit`.
 */
@Component({
  selector: 'app-game-over-panel',
  imports: [],
  templateUrl: './game-over-panel.html',
  styleUrl: './game-over-panel.css',
})
export class GameOverPanel {
  private readonly atlas = inject(SpriteAtlasService);
  private readonly audio = inject(AudioService);

  // --- Inputs & outputs (contract) ------------------------------------------
  readonly status = input.required<GameStatus>();
  readonly score = input<Score | null>(null);

  readonly restart = output<void>();
  readonly exit = output<void>();

  // --- Derived view state ---------------------------------------------------
  protected readonly isVisible = computed(() => {
    const s = this.status();
    return s === 'WON' || s === 'LOST';
  });

  protected readonly bannerPosition = computed(() => {
    const row = THEME_ROW_INDEX[this.atlas.activeTheme()] ?? 2;
    const col = this.status() === 'WON' ? 0 : 1;
    const xPercent = col * 100;
    const yPercent = (row / 3) * 100;
    return `${xPercent}% ${yPercent}%`;
  });

  protected readonly formattedElapsed = computed(() => {
    const currentScore = this.score();
    return currentScore ? formatElapsed(currentScore.elapsed) : '0s';
  });

  protected onRestart(): void {
    this.audio.playSfx('ui-blip');
    this.restart.emit();
  }

  protected onExit(): void {
    this.audio.playSfx('ui-blip');
    this.exit.emit();
  }
}
