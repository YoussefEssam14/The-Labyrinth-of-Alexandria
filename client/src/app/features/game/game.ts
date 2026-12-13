import {
  Component,
  DestroyRef,
  OnInit,
  computed,
  effect,
  HostListener,
  inject,
  signal,
  untracked,
} from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { GameFacadeService } from '../../core/state/game-facade.service';
import { GameEventBusService } from '../../core/events/game-event-bus.service';
import { AudioService } from '../../core/audio/audio.service';
import { MazeApiService } from '../../core/api/services/maze-api.service';
import { Direction, MAX_HERO_LIVES, Position } from '../../shared/models';
import { EventDto, MazeDto } from '../../core/api/dtos';
import { EndScreen } from './end-screen/end-screen';
import { Hud } from './hud/hud';
import { Facing, MazeBoard } from './maze-board/maze-board';
import { ServerErrorComponent } from '../../shared/components/server-error/server-error';
import { MazeBoard3d } from './maze-board-3d/maze-board-3d';
import {
  Camera3dMode,
  CameraViewMode,
  relativeDirectionForFirstPerson,
  turnFacing,
} from './maze-board-3d/maze-3d.utils';
import { describeLifeLoss } from './life-loss';
import { backgroundForMazeName, themeForMazeName } from '../../core/assets/maze-theme';

/** Title shown on the name plaque (swap for a server-provided name when one exists). */
const MAZE_TITLE = 'The Catacombs of Kom el-Shoqafa';

type ToastKind = 'success' | 'warning' | 'info';
type ToastIcon = 'gem' | 'heart' | 'scroll';

interface Toast {
  id: number;
  kind: ToastKind;
  icon: ToastIcon;
  message: string;
}

/**
 * @brief Gameplay screen, pharaonic theme only.
 *
 * The component owns presentation state only (pause, toasts, elapsed time,
 * facing). Positions, lives, gems and turns come from the server through
 * {@link GameFacadeService}; nothing here decides what a move means.
 */
@Component({
  selector: 'app-game',
  standalone: true,
  imports: [EndScreen, Hud, MazeBoard, MazeBoard3d],
  templateUrl: './game.html',
  styleUrl: './game.css',
})
export class GameComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly facade = inject(GameFacadeService);
  private readonly eventBus = inject(GameEventBusService);
  protected readonly audio = inject(AudioService);
  private readonly mazeApi = inject(MazeApiService);
  private readonly destroyRef = inject(DestroyRef);

  /** Static pharaonic UI chrome; theme art is resolved from the active maze. */
  protected readonly ui = {
    livesPanel: 'assets/pharaonic/ui/lives-panel.png',
    heartFull: 'assets/pharaonic/ui/heart-full.png',
    heartEmpty: 'assets/pharaonic/ui/heart-empty.png',
    compass: 'assets/pharaonic/ui/compass.png',
    compassNeedle: 'assets/pharaonic/ui/compass-needle.png',
  } as const;

  // ---- UI state ----------------------------------------------------------
  protected readonly isPaused = signal(false);
  protected readonly maze = signal<MazeDto | null>(null);
  protected readonly mazeName = signal<string | null>(null);
  protected readonly currentFacing = signal<Facing>('down');
  protected readonly activeToasts = signal<Toast[]>([]);
  /** Short flags that trigger one-shot CSS feedback on the panels. */
  protected readonly hurt = signal(false);
  protected readonly gemFlash = signal(false);
  protected readonly elapsedSeconds = signal(0);
  protected readonly viewMode = signal<CameraViewMode>('third-person');
  protected readonly is3dMode = computed(() => this.viewMode() !== '2d');
  protected readonly active3dMode = computed((): Camera3dMode => {
    const mode = this.viewMode();
    return mode === '2d' ? 'third-person' : mode;
  });
  protected readonly hurtPulse = signal(0);
  protected readonly gemPulse = signal(0);
  protected readonly teleportPulse = signal(0);

  protected readonly viewModes: readonly { id: CameraViewMode; label: string }[] = [
    { id: 'first-person', label: '1ST-PERSON' },
    { id: 'third-person', label: '3RD-PERSON' },
    { id: 'close-up', label: 'CLOSE-UP' },
    { id: '2d', label: '2D VIEW' },
  ];

  // Computed theme based on maze name
  protected readonly mazeTheme = computed(() => themeForMazeName(this.mazeName()));
  protected readonly mazeBackground = computed(() => backgroundForMazeName(this.mazeName()));

  private loadedMazeId: number | null = null;
  private toastIdCounter = 0;
  private pendingFacing: Facing | null = null;

  // ---- Server state ------------------------------------------------------
  protected readonly game = this.facade.game;
  protected readonly mazeId = computed(() => this.facade.mazeId());

  protected readonly isGameOver = computed(() => {
    const status = this.game()?.status;
    return status === 'WON' || status === 'LOST';
  });
  protected readonly gameStatus = computed(() => this.game()?.status ?? 'IN_PROGRESS');
  protected readonly isLost = computed(() => this.game()?.status === 'LOST');
  protected readonly isWon = computed(() => this.game()?.status === 'WON');

  protected readonly activeTheme = computed(() => themeForMazeName(this.mazeName()));
  protected readonly mazeTitle = computed(() => this.mazeName() ?? MAZE_TITLE);
  /** Per-theme full-screen frame behind the board. */
  protected readonly stageBackground = computed(
    () => `url(${backgroundForMazeName(this.mazeName())})`,
  );
  protected readonly livesLeft = computed(() => Math.max(0, this.game()?.hud?.lives ?? 3));
  /**
   * One entry per heart slot; true = full. The plaque shows a stable five-slot
   * row and any lives beyond that overflow into a `+N` badge.
   */
  protected readonly hearts = computed(() => {
    const left = Math.min(MAX_HERO_LIVES, this.livesLeft());
    return Array.from({ length: MAX_HERO_LIVES }, (_, i) => i < left);
  });
  protected readonly extraLives = computed(() => Math.max(0, this.livesLeft() - MAX_HERO_LIVES));

  protected readonly gemsCollected = computed(() => this.game()?.hud?.gemsCollected ?? 0);
  protected readonly enemies = computed(() => this.game()?.enemies ?? []);
  protected readonly gems = computed(() => this.game()?.gems ?? []);
  /** Every gem on the board must be collected, so the goal is what is left plus what is held. */
  protected readonly gemsRequired = computed(() => this.gems().length + this.gemsCollected());
  protected readonly turnNumber = computed(() => this.game()?.hud?.turn ?? 0);
  protected readonly levelId = computed(() => this.game()?.levelId ?? 'EASY');

  protected readonly heroPosition = computed(
    (): Position => this.game()?.hud?.position ?? this.game()?.hero.position ?? { x: 0, y: 0 },
  );

  /** Needle art points up; the server bearing is 0° = east, 90° = south. */
  protected readonly compassRotation = computed(() => {
    const bearing = this.game()?.hud?.exitBearingDegrees ?? 0;
    return (((bearing + 90) % 360) + 360) % 360;
  });

  protected readonly finalScore = computed(() => {
    const game = this.game();
    if (!game) return 0;
    return game.score?.gemsCollected ?? game.hud?.gemsCollected ?? 0;
  });

  protected readonly timeText = computed(() => {
    const total = this.elapsedSeconds();
    const mm = Math.floor(total / 60);
    const ss = total % 60;
    return `${String(mm).padStart(2, '0')}:${String(ss).padStart(2, '0')}`;
  });

  protected readonly endStats = computed(() => {
    const game = this.game();
    const score = game?.score;
    return {
      gems: score?.gemsCollected ?? game?.hud?.gemsCollected ?? 0,
      turns: score?.turns ?? game?.hud?.turn ?? 0,
      lives: score?.livesRemaining ?? game?.hud?.lives ?? 0,
      time: this.timeText(),
    };
  });

  // ---- Parchment minimap (derived from the maze the board already loaded) --
  protected readonly miniWalls = computed(() => this.findCells('WALL'));
  protected readonly miniWells = computed(() => this.findCells('WELL'));
  protected readonly miniExit = computed((): Position | null => this.findCells('EXIT')[0] ?? null);

  constructor() {
    this.eventBus.event$
      .pipe(takeUntilDestroyed())
      .subscribe((event) => this.handleGameEvent(event));

    // Fetch the maze grid whenever the selected catalogue id changes.
    effect(() => {
      const mazeId = this.mazeId();
      if (mazeId === null || mazeId === this.loadedMazeId) return;
      untracked(() => {
        this.fetchMazeSummary(mazeId);
        this.fetchMaze(mazeId);
      });
    });

    // Keep the URL pointed at the live session; restart creates a new game id.
    // A new id also restarts the clock.
    let lastGameId: string | null = null;
    effect(() => {
      const gameId = this.game()?.gameId;
      if (!gameId) return;
      untracked(() => {
        if (gameId !== lastGameId) {
          lastGameId = gameId;
          this.elapsedSeconds.set(0);
        }
        if (this.route.snapshot.queryParamMap.get('id') !== gameId) {
          void this.router.navigate([], {
            relativeTo: this.route,
            queryParams: { id: gameId },
            queryParamsHandling: 'merge',
            replaceUrl: true,
          });
        }
      });
    });

    // One tick per second while the game is actually being played.
    const timer = setInterval(() => {
      if (this.game() && !this.isPaused() && !this.isGameOver()) {
        this.elapsedSeconds.update((s) => s + 1);
      }
    }, 1000);
    this.destroyRef.onDestroy(() => clearInterval(timer));
  }

  ngOnInit(): void {
    if (typeof Audio !== 'undefined') {
      const bgMusic = new Audio('assets/audio/bg-music.mp3');
      bgMusic.loop = true;
      bgMusic.volume = 0.45;
      const unlock = () => {
        void bgMusic.play().catch(() => {});
        window.removeEventListener('pointerdown', unlock);
        window.removeEventListener('keydown', unlock);
      };
      void bgMusic.play().catch(() => {
        window.addEventListener('pointerdown', unlock, { once: true });
        window.addEventListener('keydown', unlock, { once: true });
      });
      this.destroyRef.onDestroy(() => {
        window.removeEventListener('pointerdown', unlock);
        window.removeEventListener('keydown', unlock);
        bgMusic.pause();
        bgMusic.src = '';
      });
    }
    const gameId = this.route.snapshot.queryParamMap.get('id');
    if (!gameId) {
      void this.router.navigate(['/setup']);
      return;
    }
    if (this.facade.game()?.gameId !== gameId) {
      this.facade.loadGame(gameId).subscribe({
        error: (err) => {
          console.error('Failed to load game:', err);
          if (err?.status === 0 || (typeof err?.status === 'number' && err.status >= 500)) {
            this.serverDown.set(true);
            return;
          }
          void this.router.navigate(['/']);
        },
      });
    }
  }

  // ---- Input -------------------------------------------------------------
  @HostListener('document:keydown', ['$event'])
  protected onKeydown(event: KeyboardEvent): void {
    if (event.repeat) return; // one cell per press
    const target = event.target;
    if (target instanceof HTMLElement && target.closest('input, textarea, select')) return;

    if (event.key === 'Escape' || event.key === 'p' || event.key === 'P') {
      if (this.isGameOver()) return;
      event.preventDefault();
      this.togglePause();
      return;
    }
    if (event.key === 'v' || event.key === 'V') {
      event.preventDefault();
      this.cycleViewMode();
      return;
    }
    if (this.isPaused() || this.isGameOver()) return;

    const mode = this.viewMode();
    if (mode === 'first-person' || mode === 'close-up') {
      if (event.key === 'q' || event.key === 'Q') {
        event.preventDefault();
        this.currentFacing.update((f) => turnFacing(f, -1));
        return;
      }
      if (event.key === 'e' || event.key === 'E') {
        event.preventDefault();
        this.currentFacing.update((f) => turnFacing(f, 1));
        return;
      }
    }

    const rawDirection = this.directionFromKey(event.key);
    if (rawDirection) {
      event.preventDefault();
      const direction =
        mode === 'first-person' || mode === 'close-up'
          ? relativeDirectionForFirstPerson(rawDirection, this.currentFacing())
          : rawDirection;
      this.move(direction);
    }
  }

  private directionFromKey(key: string): Direction | null {
    const map: Record<string, Direction> = {
      ArrowUp: 'UP',
      ArrowDown: 'DOWN',
      ArrowLeft: 'LEFT',
      ArrowRight: 'RIGHT',
      w: 'UP',
      W: 'UP',
      a: 'LEFT',
      A: 'LEFT',
      s: 'DOWN',
      S: 'DOWN',
      d: 'RIGHT',
      D: 'RIGHT',
    };
    return map[key] ?? null;
  }

  protected move(direction: Direction): void {
    if (!this.facade.canMove()) return;
    const facing: Record<Direction, Facing> = {
      UP: 'up',
      DOWN: 'down',
      LEFT: 'left',
      RIGHT: 'right',
    };
    const nextFacing = facing[direction] ?? 'down';
    const mode = this.viewMode();
    if (mode === 'first-person' || mode === 'close-up') {
      // Wait for server HERO_MOVED confirmation so bumping into a wall never spins the camera.
      this.pendingFacing = nextFacing;
    } else {
      this.pendingFacing = null;
      this.currentFacing.set(nextFacing);
    }
    this.facade.move(direction);
  }

  // ---- Actions -----------------------------------------------------------
  protected retryConnection(): void {
    const gameId = this.route.snapshot.queryParamMap.get('id');
    if (!gameId) return;
    this.serverDown.set(false);
    this.facade.loadGame(gameId).subscribe({
      error: (err) => {
        if (err?.status === 0 || (typeof err?.status === 'number' && err.status >= 500)) {
          this.serverDown.set(true);
          return;
        }
        void this.router.navigate(['/']);
      },
    });
  protected setViewMode(mode: CameraViewMode): void {
    this.audio.playSfx('ui-blip');
    this.viewMode.set(mode);
  }

  protected cycleViewMode(): void {
    const idx = this.viewModes.findIndex((m) => m.id === this.viewMode());
    const next = this.viewModes[(idx + 1) % this.viewModes.length];
    this.setViewMode(next.id);
  }

  protected togglePause(): void {
    this.isPaused.update((p) => !p);
    if (this.isPaused()) this.audio.playSfx('ui-blip');
  }

  protected restart(): void {
    this.audio.playSfx('ui-blip');
    this.isPaused.set(false);
    this.facade.restart();
  }

  protected exitToMenu(): void {
    this.audio.playSfx('ui-blip');
    void this.router.navigate(['/']);
  }

  // ---- Events & toasts ---------------------------------------------------
  private handleGameEvent(event: EventDto): void {
    const data = event.data ?? {};
    switch (event.type) {
      case 'HERO_MOVED':
        if (this.pendingFacing) {
          this.currentFacing.set(this.pendingFacing);
          this.pendingFacing = null;
        }
        break;
      case 'GEM_COLLECTED':
        this.audio.playSfx('gem-collect');
        this.pulse(this.gemFlash);
        this.gemPulse.update((v) => v + 1);
        this.showToast('success', 'gem', 'Gem collected! +10 points');
        break;
      case 'LIFE_LOST':
        this.audio.playSfx(
          String(data['cause'] ?? '').toUpperCase().includes('WELL') ? 'well-fall' : 'life-loss',
        );
        this.pulse(this.hurt);
        this.hurtPulse.update((v) => v + 1);
        this.showToast(
          'warning',
          'heart',
          describeLifeLoss(data['cause'], Number(data['livesRemaining'] ?? 0)),
        );
        break;
      case 'TELEPORTED_THROUGH_LOOPHOLE':
        this.audio.playSfx('teleport');
        this.teleportPulse.update((v) => v + 1);
        this.showToast('info', 'scroll', 'Teleported through a secret passage!');
        break;
      case 'GAME_ENDED':
        if (data['status'] === 'WON') {
          this.audio.playSfx('victory');
          this.showToast('success', 'gem', 'Victory! You escaped the labyrinth!');
        } else {
          this.audio.playSfx('defeat');
          this.showToast('warning', 'heart', 'Defeat! The labyrinth claims another soul…');
        }
        break;
    }
  }

  private pulse(flag: { set(value: boolean): void }): void {
    flag.set(false);
    // Re-arm on the next frame so the CSS animation restarts on back-to-back events.
    requestAnimationFrame(() => {
      flag.set(true);
      setTimeout(() => flag.set(false), 650);
    });
  }

  private showToast(kind: ToastKind, icon: ToastIcon, message: string): void {
    const toast: Toast = { id: this.toastIdCounter++, kind, icon, message };
    this.activeToasts.update((t) => [...t, toast]);
    setTimeout(() => this.activeToasts.update((t) => t.filter((x) => x.id !== toast.id)), 4000);
  }

  // ---- Maze loading ------------------------------------------------------
  private fetchMazeSummary(mazeId: number): void {
    // Fetch all mazes and find the one with this ID to get its name
    this.mazeApi.getAllMazes().subscribe({
      next: (mazes) => {
        const mazeSummary = mazes.find((m) => m.id === mazeId);
        if (mazeSummary) {
          console.log(
            '[GameComponent] Maze name:',
            mazeSummary.name,
            '-> theme:',
            themeForMazeName(mazeSummary.name),
          );
          this.mazeName.set(mazeSummary.name);
        } else {
          this.mazeName.set(null);
        }
      },
      error: (err) => {
        console.error('[GameComponent] Failed to fetch maze summary:', err);
        this.mazeName.set(null);
      },
    });
  }

  private fetchMaze(mazeId: number): void {
    this.mazeApi.getMazeById(mazeId).subscribe({
      next: (maze) => {
        this.loadedMazeId = mazeId;
        this.maze.set(maze);
      },
      error: (err) => {
        console.error('[GameComponent] Failed to load maze:', err);
        this.mazeLoadFailed.set(true);
      },
    });
  }

  private findCells(type: string): Position[] {
    const out: Position[] = [];
    this.maze()?.cells.forEach((row, y) =>
      row.forEach((cell, x) => {
        if (cell === type) out.push({ x, y });
      }),
    );
    return out;
  }
}
