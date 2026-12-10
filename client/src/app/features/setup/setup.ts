import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, inject, signal } from '@angular/core';
import {
  AbstractControl,
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';

import { ErrorDto, MazeSummaryDto, StartGameRequestDto } from '../../core/api/dtos';
import { MazeApiService } from '../../core/api/services/maze-api.service';
import { AudioService } from '../../core/audio/audio.service';
import { GameFacadeService } from '../../core/state/game-facade.service';

/** Difficulty levels accepted by the start-game endpoint. */
type Level = 'EASY' | 'MEDIUM' | 'HARD';

/**
 * @brief Validates the explorer name after trimming surrounding whitespace.
 *
 * A blank or whitespace-only name can never be submitted, and the 2–30 length
 * rule is measured on the trimmed value (so " A " counts as 1 character).
 */
function explorerNameValidator(control: AbstractControl): ValidationErrors | null {
  const trimmed = String(control.value ?? '').trim();

  if (trimmed.length === 0) {
    return { required: true };
  }
  if (trimmed.length < 2) {
    return { minlength: { requiredLength: 2, actualLength: trimmed.length } };
  }
  if (trimmed.length > 30) {
    return { maxlength: { requiredLength: 30, actualLength: trimmed.length } };
  }
  return null;
}

/**
 * @brief Game setup page.
 *
 * Lets the player pick a name, a maze from the server catalogue, and a
 * difficulty, then creates a server-side game session and opens it.
 *
 * The server owns every game rule. This component only collects input and
 * forwards it to the facade.
 */
@Component({
  imports: [ReactiveFormsModule, RouterLink],
  selector: 'app-setup',
  styleUrl: './setup.css',
  templateUrl: './setup.html',
})
export class Setup implements OnInit {
  private readonly mazeApi = inject(MazeApiService);
  private readonly gameFacade = inject(GameFacadeService);
  private readonly audio = inject(AudioService);
  private readonly router = inject(Router);

  /** Number of lives every expedition starts with (project brief). */
  protected readonly startingLives = 3;
  protected readonly livesArray = Array.from({ length: this.startingLives }, (_, i) => i);

  /** Difficulty options rendered in the difficulty select. */
  protected readonly levels: ReadonlyArray<{ value: Level; label: string }> = [
    { value: 'EASY', label: 'Easy' },
    { value: 'MEDIUM', label: 'Medium' },
    { value: 'HARD', label: 'Hard' },
  ];

  // --- Maze catalogue state -------------------------------------------------
  protected readonly mazes = signal<MazeSummaryDto[]>([]);
  protected readonly loadingMazes = signal<boolean>(false);
  protected readonly mazeError = signal<string | null>(null);

  // --- Form submission state ------------------------------------------------
  protected readonly submitting = signal<boolean>(false);
  protected readonly submitError = signal<string | null>(null);

  protected readonly form = new FormGroup({
    playerName: new FormControl('', {
      nonNullable: true,
      validators: [explorerNameValidator],
    }),
    mazeIndex: new FormControl<number | null>(null, {
      validators: [Validators.required],
    }),
    level: new FormControl<Level>('EASY', {
      nonNullable: true,
      validators: [Validators.required],
    }),
    seed: new FormControl<number | null>(null),
  });

  /** Convenience getters for template bindings and validation messages. */
  protected get playerName(): FormControl<string> {
    return this.form.controls.playerName;
  }

  protected get mazeIndex(): FormControl<number | null> {
    return this.form.controls.mazeIndex;
  }

  /**
   * The maze at the selected catalogue index, if any.
   *
   * The select tracks the array index, so two mazes sharing a name still map
   * to the exact entry (and id) the player picked.
   */
  protected get selectedMaze(): MazeSummaryDto | null {
    const index = this.form.controls.mazeIndex.value;
    if (index === null) {
      return null;
    }
    return this.mazes()[index] ?? null;
  }

  /** Grid dimensions of the selected maze, shown as a read-only row. */
  protected get gridSizeLabel(): string {
    const maze = this.selectedMaze;
    return maze ? `${maze.width} × ${maze.height}` : '—';
  }

  /** Start is enabled only for a valid form while nothing else is in flight. */
  protected get canSubmit(): boolean {
    return this.form.valid && !this.submitting() && !this.loadingMazes();
  }

  ngOnInit(): void {
    this.loadMazes();
  }

  /**
   * @brief Loads the maze catalogue from the server.
   *
   * The server is expected to return the four selectable mazes. Also used by
   * the Retry button when the first request fails.
   */
  protected loadMazes(): void {
    this.mazeError.set(null);
    this.loadingMazes.set(true);

    this.mazeApi
      .getAllMazes()
      .pipe(finalize(() => this.loadingMazes.set(false)))
      .subscribe({
        next: (mazes) => {
          this.mazes.set(mazes);
          // The select tracks an array index; reset it when the catalogue
          // changes so a stale index can never point at a different maze.
          this.form.controls.mazeIndex.setValue(null);
          // With a single maze there is nothing to choose, so preselect it.
          if (mazes.length === 1) {
            this.form.controls.mazeIndex.setValue(0);
          }
        },
        error: () => {
          this.mazeError.set('Could not load the maze catalogue. Please try again.');
        },
      });
  }

  /**
   * @brief Validates the form and asks the facade to create a game.
   *
   * On success the returned game id becomes the route to the game screen.
   */
  protected submit(): void {
    this.playBlip();
    this.submitError.set(null);

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    if (this.submitting()) {
      return;
    }

    const { playerName, mazeIndex, level, seed } = this.form.getRawValue();

    // The player picks a catalogue entry by index; the API receives its id.
    // Using the index keeps duplicate maze names unambiguous.
    const selectedMaze = mazeIndex === null ? undefined : this.mazes()[mazeIndex];
    if (!selectedMaze) {
      this.submitError.set('Please choose a maze.');
      return;
    }

    const request: StartGameRequestDto = {
      playerName: playerName.trim(),
      mazeId: selectedMaze.id,
      level,
      seed,
    };

    this.submitting.set(true);
    this.gameFacade
      .startGame(request)
      .pipe(finalize(() => this.submitting.set(false)))
      .subscribe({
        next: (game) => {
          // The app routes by query param today; the guide suggests the path
          // form /game/:gameId. Changing that route also changes Home.
          void this.router.navigate(['/game'], { queryParams: { id: game.gameId } });
        },
        error: (error: HttpErrorResponse) => {
          this.submitError.set(this.describeError(error));
        },
      });
  }

  /** Plays the shared UI click sound for setup interactions. */
  protected playBlip(): void {
    this.audio.playSfx('ui-blip');
  }

  /** Retries the maze catalogue request with a click sound. */
  protected retryMazes(): void {
    this.playBlip();
    this.loadMazes();
  }

  private describeError(error: HttpErrorResponse): string {
    if (error.status === 0) {
      return 'Unable to reach the server. Please check your connection and try again.';
    }

    const body = error.error as Partial<ErrorDto> | null;
    return body?.message || 'Could not start the game. Please try again.';
  }
}
