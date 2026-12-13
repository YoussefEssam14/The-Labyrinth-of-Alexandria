import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal, OnInit } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';

import { ErrorDto, StartGameRequestDto, MazeSummaryDto } from '../../core/api/dtos';
import { AudioService } from '../../core/audio/audio.service';
import { MazeApiService } from '../../core/api/services/maze-api.service';
import { GameFacadeService } from '../../core/state/game-facade.service';

/** Difficulty level IDs accepted by the start-game endpoint. */
type Level = string;

/**
 * @brief Game setup page.
 *
 * Fetches available mazes from the server and lets the player pick one
 * along with a difficulty, then creates a server-side game session.
 *
 * The server owns every game rule — this component only collects input 
 * and forwards it to the facade.
 */
@Component({
  imports: [ReactiveFormsModule, RouterLink],
  selector: 'app-setup',
  styleUrl: './setup.css',
  templateUrl: './setup.html',
})
export class Setup implements OnInit {
  private readonly gameFacade = inject(GameFacadeService);
  private readonly audio = inject(AudioService);
  private readonly router = inject(Router);
  private readonly mazeApi = inject(MazeApiService);

  /** Mazes fetched from the server */
  protected readonly mazes = signal<MazeSummaryDto[]>([]);
  protected readonly loadingMazes = signal<boolean>(false);
  protected readonly mazeError = signal<string | null>(null);

  /** Number of lives every expedition starts with (project brief). */
  protected readonly startingLives = 3;
  protected readonly livesArray = Array.from({ length: this.startingLives }, (_, i) => i);

  /** Difficulty options fetched from the server (with standard fallback). */
  protected readonly levels = signal<ReadonlyArray<{ value: Level; label: string }>>([
    { value: 'EASY', label: 'Easy' },
    { value: 'MEDIUM', label: 'Medium' },
    { value: 'HARD', label: 'Hard' },
  ]);

  // --- Form submission state ------------------------------------------------
  protected readonly submitting = signal<boolean>(false);
  protected readonly submitError = signal<string | null>(null);

  protected readonly form = new FormGroup({
    mazeId: new FormControl<number | null>(null, {
      validators: [Validators.required],
    }),
    level: new FormControl<Level>('EASY', {
      nonNullable: true,
      validators: [Validators.required],
    }),
    seed: new FormControl<number | null>(null),
  });

  /** Convenience getter for template bindings. */
  protected get mazeId(): FormControl<number | null> {
    return this.form.controls.mazeId;
  }

  /** The selected maze summary */
  protected get selectedMaze(): MazeSummaryDto | null {
    const id = this.form.controls.mazeId.value;
    return id !== null ? (this.mazes().find(m => m.id === id) ?? null) : null;
  }

  /** Grid dimensions of the selected maze, shown as a read-only row. */
  protected get gridSizeLabel(): string {
    const maze = this.selectedMaze;
    return maze ? `${maze.width} × ${maze.height}` : '—';
  }

  /** Start is enabled only for a valid form while nothing is in flight. */
  protected get canSubmit(): boolean {
    return this.form.valid && !this.submitting() && !this.loadingMazes();
  }

  ngOnInit(): void {
    this.loadMazes();
    this.loadLevels();
  }

  private loadLevels(): void {
    this.mazeApi.getLevels().subscribe({
      next: (levelIds) => {
        if (!levelIds.length) return;
        this.levels.set(
          levelIds.map((id) => ({
            value: id,
            label: id.charAt(0).toUpperCase() + id.slice(1).toLowerCase(),
          })),
        );
        if (!levelIds.includes(this.form.controls.level.value)) {
          this.form.controls.level.setValue(levelIds[0]);
        }
      },
      error: () => {
        // Keep the standard fallback levels if the endpoint is unavailable.
      },
    });
  }

  /**
   * @brief Loads the maze catalogue from the server.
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
          // Preselect the first maze if available
          if (mazes.length > 0 && this.form.controls.mazeId.value === null) {
            this.form.controls.mazeId.setValue(mazes[0].id);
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

    const { mazeId, level, seed } = this.form.getRawValue();

    if (mazeId === null) {
      this.submitError.set('Please choose a maze.');
      return;
    }

    const request: StartGameRequestDto = {
      mazeId,
      level,
      seed,
    };

    this.submitting.set(true);
    this.gameFacade
      .startGame(request)
      .pipe(finalize(() => this.submitting.set(false)))
      .subscribe({
        next: (game) => {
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

  private describeError(error: HttpErrorResponse): string {
    if (error.status === 0) {
      return 'Unable to reach the server. Please check your connection and try again.';
    }

    const body = error.error as Partial<ErrorDto> | null;
    return body?.message || 'Could not start the game. Please try again.';
  }
}
