import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { CellType, Position } from '../../../shared/models';
import { EnemyDto, GemDto, MazeDto } from '../../../core/api/dtos';
import { MazeTheme } from '../../../core/assets/sprite.types';
import {
  CharacterRole,
  MazeSpritesService,
  MazeStyle,
  TileKind,
} from '../../../core/assets/maze-sprites.service';

export type Facing = 'down' | 'up' | 'left' | 'right';
type Occupant = 'hero' | 'enemy' | 'gem' | null;
type SpriteAnim = 'bob' | 'gem' | null;

interface BoardCell {
  x: number;
  y: number;
  type: CellType;
  tile: MazeStyle;
  occupant: Occupant;
  sprite?: MazeStyle;
  anim: SpriteAnim;
  flip: boolean;
}

/** Difficulty changes which of the three enemy illustrations leads the patrol. */
const ENEMY_ORDER: Record<string, CharacterRole[]> = {
  EASY: ['enemy-1', 'enemy-2', 'enemy-3'],
  MEDIUM: ['enemy-2', 'enemy-3', 'enemy-1'],
  HARD: ['enemy-3', 'enemy-2', 'enemy-1'],
};

function tileKind(type: CellType): TileKind {
  switch (type) {
    case 'WALL':
      return 'wall';
    case 'WELL':
      return 'well';
    case 'ENTRANCE':
      return 'entrance';
    case 'EXIT':
      return 'exit';
    case 'LOOPHOLE':
      return 'loophole';
    default:
      return 'floor';
  }
}

/**
 * @brief Renders the maze grid, hero, enemies and gems.
 *
 * The component is a pure view: it receives the server state and paints it
 * with the selected theme's `board/` sprites. It never decides what a move
 * means. Cells are read as cells[y][x].
 */
@Component({
  selector: 'app-maze-board',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div
      class="board"
      role="grid"
      aria-label="Maze board"
      [style.--cols]="cols()"
      [style.--rows]="rows()"
      [style.--accent]="accent()"
    >
      @for (cell of cells(); track cell.y * cols() + cell.x) {
        <div
          class="cell"
          [class.cell--wall]="cell.type === 'WALL'"
          [class.cell--well]="cell.type === 'WELL'"
          [class.cell--entrance]="cell.type === 'ENTRANCE'"
          [class.cell--exit]="cell.type === 'EXIT'"
          [class.cell--loophole]="cell.type === 'LOOPHOLE'"
          [class.cell--hero]="cell.occupant === 'hero'"
          [class.cell--enemy]="cell.occupant === 'enemy'"
          [class.cell--gem]="cell.occupant === 'gem'"
          role="gridcell"
          [attr.aria-label]="describe(cell)"
        >
          <span class="tile" [style]="cell.tile"></span>
          @if (cell.sprite; as spriteStyle) {
            <span
              class="sprite"
              [class.sprite--bob]="cell.anim === 'bob'"
              [class.sprite--gem]="cell.anim === 'gem'"
              [class.sprite--flip]="cell.flip"
              [class.sprite--dead]="cell.occupant === 'hero' && lost()"
            >
              <span class="sprite-art" [style]="spriteStyle"></span>
            </span>
          }
        </div>
      }
    </div>
  `,
  styles: [
    `
      :host {
        display: grid;
        place-items: center;
        width: 100%;
        height: 100%;
      }
      .board {
        display: grid;
        grid-template-columns: repeat(var(--cols, 12), 1fr);
        grid-template-rows: repeat(var(--rows, 12), 1fr);
        aspect-ratio: var(--cols, 12) / var(--rows, 12);
        width: min(100%, 74vh);
        max-height: 100%;
        border: 3px solid var(--accent, #7d5b28);
        border-radius: 4px;
        box-shadow:
          0 0 0 2px #120d08,
          0 18px 46px rgba(0, 0, 0, 0.8),
          inset 0 0 34px rgba(0, 0, 0, 0.5);
        background: #1a130c;
        user-select: none;
      }
      .cell {
        position: relative;
        overflow: hidden;
      }
      .tile {
        position: absolute;
        inset: 0;
        background-position: center;
        background-repeat: no-repeat;
        pointer-events: none;
      }
      .cell--wall .tile {
        filter: brightness(0.9) saturate(0.92);
      }
      .cell:not(.cell--wall)::before {
        content: '';
        position: absolute;
        inset: 0;
        box-shadow: inset 0 0 0 1px rgba(0, 0, 0, 0.18);
        pointer-events: none;
        z-index: 1;
      }
      .cell--wall::after {
        content: '';
        position: absolute;
        inset: 0;
        box-shadow:
          inset 0 -6px 8px rgba(0, 0, 0, 0.38),
          inset 0 4px 0 rgba(255, 255, 255, 0.08),
          inset 0 0 0 1px rgba(0, 0, 0, 0.25);
        pointer-events: none;
      }
      .cell--entrance .tile {
        filter: drop-shadow(0 0 6px rgba(94, 232, 168, 0.45));
      }
      .cell--exit .tile {
        animation: exit-pulse 2.2s ease-in-out infinite;
      }
      .cell--exit::after {
        content: '';
        position: absolute;
        inset: 4%;
        border: 2px solid rgba(255, 218, 110, 0.72);
        border-radius: 3px;
        box-shadow: inset 0 0 12px rgba(255, 214, 110, 0.4);
        pointer-events: none;
        z-index: 1;
      }
      .cell--loophole .tile {
        animation: loophole-pulse 2.4s ease-in-out infinite;
      }
      .cell--well .tile {
        filter: drop-shadow(0 3px 5px rgba(0, 0, 0, 0.7)) brightness(0.88);
      }
      .cell--well::after {
        content: '';
        position: absolute;
        inset: 10%;
        border-radius: 50%;
        box-shadow: inset 0 0 10px rgba(0, 0, 0, 0.65);
        pointer-events: none;
        z-index: 1;
      }
      .cell--enemy::before {
        content: '';
        position: absolute;
        inset: 12%;
        z-index: 1;
        border-radius: 50%;
        background: radial-gradient(
          circle at 50% 56%,
          rgba(255, 82, 64, 0.36),
          rgba(255, 60, 48, 0.12) 58%,
          transparent 76%
        );
        box-shadow:
          inset 0 0 0 2px rgba(255, 110, 90, 0.62),
          0 0 10px rgba(255, 72, 56, 0.42);
        pointer-events: none;
      }
      .cell--gem::before {
        content: '';
        position: absolute;
        inset: 18%;
        z-index: 1;
        border-radius: 50%;
        background: radial-gradient(circle, rgba(120, 235, 255, 0.28), transparent 72%);
        pointer-events: none;
      }
      .cell--hero {
        z-index: 1;
      }
      .cell--hero .tile {
        filter: brightness(1.14) saturate(1.08);
      }
      /* Soft golden ring under the hero marks the current cell. */
      .cell--hero::before {
        content: '';
        position: absolute;
        inset: 7%;
        z-index: 1;
        border-radius: 50%;
        background: radial-gradient(
          circle at 50% 56%,
          rgba(255, 226, 140, 0.42),
          rgba(255, 192, 70, 0.14) 55%,
          transparent 72%
        );
        box-shadow:
          inset 0 0 0 2px rgba(255, 232, 158, 0.68),
          0 0 14px rgba(255, 198, 80, 0.55);
        animation: hero-cell-pulse 2.1s ease-in-out infinite;
        pointer-events: none;
      }
      /* Pulsing gold frame makes the occupied cell readable at a glance. */
      .cell--hero::after {
        content: '';
        position: absolute;
        inset: 0;
        z-index: 1;
        border: 2px solid rgba(255, 220, 120, 0.9);
        border-radius: 2px;
        box-shadow:
          inset 0 0 14px rgba(255, 200, 80, 0.55),
          0 0 10px rgba(255, 200, 80, 0.45);
        animation: hero-cell-ring 2.1s ease-in-out infinite;
        pointer-events: none;
      }
      .sprite {
        position: absolute;
        inset: 1%;
        z-index: 2;
        pointer-events: none;
        filter: drop-shadow(0 4px 3px rgba(0, 0, 0, 0.6));
      }
      .sprite-art {
        position: absolute;
        inset: 0;
        background-position: center;
        background-repeat: no-repeat;
        background-size: contain;
      }
      .sprite--flip .sprite-art {
        transform: scaleX(-1);
      }
      .sprite--bob {
        animation: board-bob 2.6s ease-in-out infinite;
      }
      .sprite--gem {
        inset: 12%;
        animation: board-gem 1.4s ease-in-out infinite;
      }
      .sprite--dead {
        animation: none;
        filter: grayscale(0.85) brightness(0.6);
      }
      @keyframes board-bob {
        0%,
        100% {
          transform: translateY(0);
        }
        50% {
          transform: translateY(-3%);
        }
      }
      @keyframes board-gem {
        0%,
        100% {
          transform: scale(0.94) translateY(0);
        }
        50% {
          transform: scale(1.06) translateY(-4%);
        }
      }
      @keyframes exit-pulse {
        0%,
        100% {
          filter: brightness(1);
        }
        50% {
          filter: brightness(1.25) drop-shadow(0 0 10px rgba(255, 214, 110, 0.65));
        }
      }
      @keyframes loophole-pulse {
        0%,
        100% {
          filter: drop-shadow(0 0 5px rgba(96, 226, 255, 0.45));
        }
        50% {
          filter: drop-shadow(0 0 10px rgba(96, 226, 255, 0.85)) brightness(1.12);
        }
      }
      @keyframes hero-cell-pulse {
        0%,
        100% {
          opacity: 0.6;
          transform: scale(0.94);
        }
        50% {
          opacity: 1;
          transform: scale(1.03);
        }
      }
      @keyframes hero-cell-ring {
        0%,
        100% {
          opacity: 0.55;
          box-shadow:
            inset 0 0 8px rgba(255, 200, 80, 0.35),
            0 0 6px rgba(255, 200, 80, 0.25);
        }
        50% {
          opacity: 1;
          box-shadow:
            inset 0 0 18px rgba(255, 210, 95, 0.7),
            0 0 12px rgba(255, 200, 80, 0.55);
        }
      }
    `,
  ],
})
export class MazeBoard {
  private readonly sprites = inject(MazeSpritesService);

  readonly maze = input.required<MazeDto>();
  readonly theme = input<MazeTheme>('pharaonic');
  readonly hero = input.required<Position>();
  readonly enemies = input<EnemyDto[]>([]);
  readonly gems = input<GemDto[]>([]);
  readonly facing = input<Facing>('down');
  readonly level = input<string>('EASY');
  readonly lost = input<boolean>(false);

  protected readonly cols = computed(() => this.maze().width);
  protected readonly rows = computed(() => this.maze().height);
  protected readonly accent = computed(() => this.sprites.accentColor(this.theme()));

  protected readonly cells = computed((): BoardCell[] => {
    const maze = this.maze();
    const theme = this.theme();
    const hero = this.hero();
    const facing = this.facing();
    const level = this.level().toUpperCase();
    const enemyOrder = ENEMY_ORDER[level] ?? ENEMY_ORDER['EASY'];

    const enemyIndex = new Map<string, number>();
    this.enemies().forEach((enemy, index) =>
      enemyIndex.set(`${enemy.position.x},${enemy.position.y}`, index),
    );

    const gemIndex = new Map<string, number>();
    this.gems().forEach((gem, index) => gemIndex.set(`${gem.position.x},${gem.position.y}`, index));

    const result: BoardCell[] = [];
    for (let y = 0; y < maze.height; y++) {
      for (let x = 0; x < maze.width; x++) {
        const key = `${x},${y}`;
        const type = maze.cells[y][x];
        const tile = this.sprites.tileStyle(theme, tileKind(type));

        let occupant: Occupant = null;
        let sprite: MazeStyle | undefined;
        let anim: SpriteAnim = null;
        let flip = false;

        if (hero.x === x && hero.y === y) {
          occupant = 'hero';
          sprite = this.sprites.characterStyle(theme, 'hero');
          anim = 'bob';
          flip = facing === 'left';
        } else if (enemyIndex.has(key)) {
          occupant = 'enemy';
          const role = enemyOrder[enemyIndex.get(key)! % enemyOrder.length] ?? 'enemy-1';
          sprite = this.sprites.characterStyle(theme, role);
          anim = 'bob';
        } else if (gemIndex.has(key)) {
          occupant = 'gem';
          sprite = this.sprites.gemStyle(theme);
          anim = 'gem';
        }

        result.push({ x, y, type, tile, occupant, sprite, anim, flip });
      }
    }
    return result;
  });

  protected describe(cell: BoardCell): string {
    const what = cell.occupant ? `${cell.occupant} on ` : '';
    return `${what}${cell.type.toLowerCase()} at ${cell.x}, ${cell.y}`;
  }
}
