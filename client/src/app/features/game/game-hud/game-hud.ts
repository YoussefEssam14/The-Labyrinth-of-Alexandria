import {
  Component,
  DestroyRef,
  computed,
  inject,
  input,
  signal,
  WritableSignal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import { SpriteAtlasService } from '../../../core/assets/sprite-atlas.service';
import { AudioService } from '../../../core/audio/audio.service';
import { GameEventBusService } from '../../../core/events/game-event-bus.service';
import { MAX_HERO_LIVES } from '../../../shared/models';

const FLASH_DURATION_MS = 500;

/**
 * @brief Event-driven HUD component for the active game session.
 *
 * Displays lives, gems collected, turn count, difficulty level, sound
 * toggles, and a theme-aware compass pointing toward the nearest exit.
 * Subscribes to {@link GameEventBusService} to trigger visual flashes
 * and sound effects without polling.
 */
@Component({
  selector: 'app-game-hud',
  imports: [],
  templateUrl: './game-hud.html',
  styleUrl: './game-hud.css',
})
export class GameHud {
  private readonly eventBus = inject(GameEventBusService);
  private readonly atlas = inject(SpriteAtlasService);
  private readonly destroyRef = inject(DestroyRef);
  protected readonly audio = inject(AudioService);

  // --- Required inputs (contract) -------------------------------------------
  readonly lives = input.required<number>();
  readonly gems = input.required<number>();
  readonly turns = input.required<number>();
  readonly level = input.required<string>();
  readonly bearing = input.required<number>();

  // --- Static life-slot range -----------------------------------------------
  protected readonly maxLives = MAX_HERO_LIVES;
  protected readonly lifeSlots = Array.from({ length: MAX_HERO_LIVES }, (_, i) => i);

  // --- Event-driven visual reaction state -----------------------------------
  protected readonly damageFlash = signal<boolean>(false);
  protected readonly gemPulse = signal<boolean>(false);
  protected readonly portalFlash = signal<boolean>(false);

  // --- Theme-aware sprite frames --------------------------------------------
  protected readonly compassFrame = computed(() => this.atlas.getCompassFrame(this.bearing()));
  protected readonly gemFrame = computed(() => this.atlas.getFrame('gem-0'));

  private readonly flashTimers = new Map<WritableSignal<boolean>, ReturnType<typeof setTimeout>>();

  constructor() {
    this.destroyRef.onDestroy(() => {
      for (const timer of this.flashTimers.values()) {
        clearTimeout(timer);
      }
      this.flashTimers.clear();
    });

    this.eventBus.event$.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((event) => {
      switch (event.type) {
        case 'LIFE_LOST':
          this.triggerFlash(this.damageFlash);
          this.audio.playSfx('life-loss');
          break;
        case 'GEM_COLLECTED':
          this.triggerFlash(this.gemPulse);
          this.audio.playSfx('gem-collect');
          break;
        case 'TELEPORTED_THROUGH_LOOPHOLE':
          this.triggerFlash(this.portalFlash);
          break;
      }
    });
  }

  private triggerFlash(target: WritableSignal<boolean>): void {
    const existing = this.flashTimers.get(target);
    if (existing !== undefined) {
      clearTimeout(existing);
    }

    target.set(true);
    const timer = setTimeout(() => {
      target.set(false);
      this.flashTimers.delete(target);
    }, FLASH_DURATION_MS);

    this.flashTimers.set(target, timer);
  }
}
