import { Component, HostListener, inject, input, output } from '@angular/core';

import { AudioService } from '../../../core/audio/audio.service';
import { Direction } from '../../../shared/models';

const KEY_TO_DIRECTION: Record<string, Direction> = {
  ArrowUp: Direction.UP,
  ArrowDown: Direction.DOWN,
  ArrowLeft: Direction.LEFT,
  ArrowRight: Direction.RIGHT,
  w: Direction.UP,
  W: Direction.UP,
  s: Direction.DOWN,
  S: Direction.DOWN,
  a: Direction.LEFT,
  A: Direction.LEFT,
  d: Direction.RIGHT,
  D: Direction.RIGHT,
};

const EDITABLE_TAGS = new Set(['INPUT', 'TEXTAREA', 'SELECT']);

/**
 * @brief 4-way movement control component (keyboard + on-screen D-pad).
 *
 * Emits {@link Direction} on click and Arrow/WASD keys unless disabled.
 */
@Component({
  selector: 'app-direction-controls',
  imports: [],
  templateUrl: './direction-controls.html',
  styleUrl: './direction-controls.css',
})
export class DirectionControls {
  private readonly audio = inject(AudioService);

  // --- Inputs & outputs (contract) ------------------------------------------
  readonly disabled = input(false);
  readonly move = output<Direction>();

  protected readonly Direction = Direction;

  @HostListener('window:keydown', ['$event'])
  protected onKeyDown(event: KeyboardEvent): void {
    if (this.disabled() || event.ctrlKey || event.altKey || event.metaKey) {
      return;
    }

    const target = event.target as HTMLElement | null;
    if (target && (EDITABLE_TAGS.has(target.tagName) || target.isContentEditable)) {
      return;
    }

    const direction = KEY_TO_DIRECTION[event.key];
    if (!direction) {
      return;
    }

    event.preventDefault();
    this.emitMove(direction);
  }

  protected emitMove(direction: Direction): void {
    if (this.disabled()) {
      return;
    }
    this.audio.playSfx('ui-blip');
    this.move.emit(direction);
  }
}
