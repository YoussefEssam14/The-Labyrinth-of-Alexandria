import { Component, OnInit, computed, inject, signal, effect, untracked, HostListener } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { CommonModule } from '@angular/common';
import { GameFacadeService } from '../../core/state/game-facade.service';
import { GameEventBusService } from '../../core/events/game-event-bus.service';
import { AudioService } from '../../core/audio/audio.service';
import { MazeApiService } from '../../core/api/services/maze-api.service';
import { Direction, Position } from '../../shared/models';
import { MazeDto } from '../../core/api/dtos';
import { EndScreen } from './end-screen/end-screen';
import { MazeBoard, Facing } from './maze-board/maze-board';
import { SpritesheetService } from '../../core/assets/spritesheet.service';

interface Toast {
  id: number;
  type: 'success' | 'warning' | 'info';
  message: string;
}

/**
 * Game Component
 * 
 * Professional UX/UI gameplay screen
 * Features: Real-time HUD updates, toast notifications, event system integration
 */
@Component({
  selector: 'app-game',
  standalone: true,
  imports: [CommonModule, EndScreen, MazeBoard],
  templateUrl: './game.html',
  styleUrl: './game.css'
})
export class GameComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly facade = inject(GameFacadeService);
  private readonly eventBus = inject(GameEventBusService);
  private readonly audio = inject(AudioService);
  private readonly mazeApi = inject(MazeApiService);
  private readonly sprites = inject(SpritesheetService);

  // UI State
  protected readonly isPaused = signal(false);
  protected readonly compassRotation = signal(0);
  protected readonly maze = signal<MazeDto | null>(null);
  protected readonly currentFacing = signal<Facing>('down');
  protected readonly activeToasts = signal<Toast[]>([]);
  private loadedMazeId: number | null = null;
  private toastIdCounter = 0;

  // Game state from facade
  protected readonly game = this.facade.game;
  protected readonly isGameOver = computed(() => {
    const status = this.game()?.status;
    return status === 'WON' || status === 'LOST';
  });
  
  protected readonly gameStatus = computed(() => this.game()?.status ?? 'IN_PROGRESS');
  protected readonly finalScore = computed(() => {
    const game = this.game();
    if (!game || !game.score) return 0;
    return game.score.gemsCollected * 10 + game.score.livesRemaining * 50;
  });

  // HUD data
  protected readonly lives = computed(() => {
    const maxLives = 3;
    const hud = this.game()?.hud;
    const currentLives = hud?.lives ?? 3;
    return Array(maxLives).fill(false).map((_, i) => i < currentLives);
  });

  protected readonly gemsCollected = computed(() => {
    const hud = this.game()?.hud;
    return hud?.gemsCollected ?? 0;
  });

  protected readonly turnNumber = computed(() => {
    const hud = this.game()?.hud;
    return hud?.turn ?? 0;
  });

  protected readonly heroPosition = computed((): Position => {
    return this.game()?.hero.position ?? { x: 0, y: 0 };
  });

  protected readonly enemies = computed(() => {
    return this.game()?.enemies ?? [];
  });

  protected readonly gems = computed(() => {
    return this.game()?.gems ?? [];
  });

  protected readonly levelId = computed(() => {
    return this.game()?.levelId ?? 'EASY';
  });

  protected readonly isLost = computed(() => {
    return this.game()?.status === 'LOST';
  });

  // Maze ID comes from the facade (stored during startGame/loadGame)
  protected readonly mazeId = computed(() => this.facade.mazeId());

  protected readonly gemsRequired = computed(() => {
    // All gems on the board need to be collected
    return this.gems().length + this.gemsCollected();
  });

  // Sprite-sheet driven HUD icons (heart row: frame 0 full, frame 1 empty)
  protected readonly heartFull = this.sprites.style('heart', 0);
  protected readonly heartEmpty = this.sprites.style('heart', 1);
  protected readonly gemIcon = this.sprites.style('gem');

  // Parchment minimap, derived from the maze the board already loaded
  protected readonly miniWalls = computed(() => {
    const m = this.maze();
    if (!m) return [] as Position[];
    const out: Position[] = [];
    m.cells.forEach((row, y) => row.forEach((c, x) => { if (c === 'WALL') out.push({ x, y }); }));
    return out;
  });
  protected readonly miniExit = computed((): Position | null => this.findCell('EXIT'));
  protected readonly miniEntrance = computed((): Position | null => this.findCell('ENTRANCE'));
  protected readonly miniWells = computed(() => this.findCells('WELL'));

  private findCells(type: string): Position[] {
    const m = this.maze();
    const out: Position[] = [];
    m?.cells.forEach((row, y) => row.forEach((c, x) => { if (c === type) out.push({ x, y }); }));
    return out;
  }
  private findCell(type: string): Position | null {
    return this.findCells(type)[0] ?? null;
  }

  constructor() {
    // Listen to game events for audio feedback and notifications
    this.eventBus.event$
      .pipe(takeUntilDestroyed())
      .subscribe((event) => {
        this.handleGameEvent(event);
      });

    // Update compass based on recent movement
    effect(() => {
      const pos = this.heroPosition();
      untracked(() => {
        this.updateCompass();
      });
    });

    // Fetch maze when mazeId changes
    effect(() => {
      const mazeId = this.mazeId();
            if (mazeId === null || mazeId === this.loadedMazeId) return;
      untracked(() => this.fetchMaze(mazeId));
    });
  }

  ngOnInit(): void {
    const gameId = this.route.snapshot.queryParamMap.get('id');
    
    console.log('[GameComponent] ngOnInit:', { gameId, currentGame: this.facade.game()?.gameId });
    
    if (!gameId) {
      this.router.navigate(['/setup']);
      return;
    }

    if (this.facade.game()?.gameId !== gameId) {
      console.log('[GameComponent] Loading game:', gameId);
      this.facade.loadGame(gameId).subscribe({
        error: (err) => {
          console.error('Failed to load game:', err);
          this.router.navigate(['/']);
        }
      });
    } else {
      console.log('[GameComponent] Game already loaded');
    }
  }

  private handleGameEvent(event: any): void {
    switch (event.type) {
      case 'GEM_COLLECTED':
        this.audio.playSfx('gem-collect');
        this.showToast('success', '💎 Gem collected! +10 points');
        break;
      
      case 'LIFE_LOST':
        this.audio.playSfx('life-loss');
        const livesLeft = event.livesRemaining ?? 0;
        this.showToast('warning', `❤️ Life lost! ${livesLeft} remaining`);
        break;
      
      case 'TELEPORTED_THROUGH_LOOPHOLE':
        this.showToast('info', '🌀 Teleported through loophole!');
        break;
      
      case 'GAME_ENDED':
        const isVictory = event.status === 'WON';
        if (isVictory) {
          this.showToast('success', '🎉 Victory! You escaped the labyrinth!');
        } else {
          this.showToast('warning', '💀 Defeat! The labyrinth claims another soul...');
        }
        break;
    }
  }

  private showToast(type: 'success' | 'warning' | 'info', message: string): void {
    const toast: Toast = {
      id: this.toastIdCounter++,
      type,
      message
    };
    
    this.activeToasts.update(toasts => [...toasts, toast]);
    
    setTimeout(() => {
      this.activeToasts.update(toasts => toasts.filter(t => t.id !== toast.id));
    }, 4000);
  }

  @HostListener('document:keydown', ['$event'])
  protected onKeydown(event: KeyboardEvent): void {
    if (this.isPaused() || this.isGameOver()) return;

    const target = event.target;
    if (target instanceof HTMLElement && target.closest('input, textarea, select')) {
      return;
    }

    const direction = this.getDirectionFromKey(event.key);
    if (direction) {
      event.preventDefault();
      this.move(direction);
    }

    if (event.key === 'Escape' || event.key === 'p' || event.key === 'P') {
      event.preventDefault();
      this.togglePause();
    }
  }

  private getDirectionFromKey(key: string): Direction | null {
    const keyMap: Partial<Record<string, Direction>> = {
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
    return keyMap[key] ?? null;
  }

  protected move(direction: Direction): void {
    if (!this.facade.canMove()) return;

    this.updateCompassForDirection(direction);
    this.updateFacing(direction);
    this.facade.move(direction);
  }

  private updateFacing(direction: Direction): void {
    const facingMap: Record<Direction, Facing> = {
      'UP': 'up',
      'DOWN': 'down',
      'LEFT': 'left',
      'RIGHT': 'right',
    };
    this.currentFacing.set(facingMap[direction] ?? 'down');
  }

  private fetchMaze(mazeId: number): void {
    console.log('[GameComponent] Fetching maze:', mazeId);
    this.mazeApi.getMazeById(mazeId).subscribe({
      next: (maze) => {
        console.log('[GameComponent] Maze loaded successfully:', {
          id: mazeId,
          width: maze.width,
          height: maze.height,
          cellsCount: maze.cells.length
        });
        this.loadedMazeId = mazeId;
        this.maze.set(maze);
      },
      error: (err) => {
        console.error('[GameComponent] Failed to load maze:', err);
      }
    });
  }

  protected togglePause(): void {
    this.isPaused.update(paused => !paused);
    if (this.isPaused()) {
      this.audio.playSfx('ui-blip');
    }
  }

  protected restart(): void {
    this.audio.playSfx('ui-blip');
    this.facade.restart();
  }

  protected exitToMenu(): void {
    this.audio.playSfx('ui-blip');
    this.router.navigate(['/']);
  }

  private updateCompass(): void {
    const wobble = (Math.random() - 0.5) * 5;
    this.compassRotation.set(wobble);
  }

  private updateCompassForDirection(direction: Direction): void {
    const rotations: Record<Direction, number> = {
      'UP': 0,
      'RIGHT': 90,
      'DOWN': 180,
      'LEFT': 270,
    };
    
    const targetRotation = rotations[direction] ?? 0;
    this.compassRotation.set(targetRotation);
    
    setTimeout(() => this.updateCompass(), 600);
  }
}
