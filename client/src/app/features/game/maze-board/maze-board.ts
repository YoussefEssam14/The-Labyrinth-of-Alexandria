import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { EnemyDto, GemDto, MazeDto } from '../../../core/api/dtos';
import { SpriteName } from '../../../core/assets/labyrinth-atlas';
import { SpriteStyle, SpritesheetService } from '../../../core/assets/spritesheet.service';
import { CellType, Position } from '../../../shared/models';
export type Facing = 'up' | 'down' | 'left' | 'right';
export type BoardTheme = 'classic' | 'pharaonic' | 'greek' | 'library';

/** Painted tiles cut from the reference gameplay art (public/assets/ui). */
type UiTile =
  | 'wall' | 'floor' | 'floor_rocks_a' | 'floor_rocks_b' | 'floor_rocks_c'
  | 'entrance' | 'exit' | 'well' | 'loophole';

const FLOORS: UiTile[] = ['floor', 'floor_rocks_a', 'floor', 'floor', 'floor_rocks_b', 'floor', 'floor_rocks_c', 'floor'];

const uiTile = (name: UiTile): SpriteStyle => ({
  'background-image': `url(/assets/ui/tile_${name}.png)`,
  'background-size': '100% 100%',
  'background-repeat': 'no-repeat',
});

interface BoardCell {
  x: number;
  y: number;
  type: CellType;
  tile: SpriteStyle;
  occupant: 'hero' | 'enemy' | 'gem' | null;
  sprite: SpriteStyle | null;
}

/** The painted hero has one side view; "left" is the same row mirrored by `.sprite--flip`. */
const HERO_SPRITE: Record<Facing, SpriteName> = {
  up: 'hero_idle',
  down: 'hero_idle',
  left: 'hero_idle',
  right: 'hero_idle',
};

/** Which monster skin guards a maze, by difficulty (random walk -> greedy chase -> shortest path). */
const ENEMY_SKIN: Record<string, SpriteName> = {
  EASY: 'mummy',
  MEDIUM: 'anubis_guard',
  HARD: 'ghost_pharaoh',
};

/**
 * @brief Draws the maze grid and everything standing on it.
 *
 * Pure view: it receives positions from the server state and renders them
 * with the spritesheet. It makes no decision about what a move means.
 * Cells are read as cells[y][x].
 */
@Component({
  selector: 'app-maze-board',
  changeDetection: ChangeDetectionStrategy.OnPush,
  standalone: true,
  // Exposed on the host so the parent can size the board to fit its container.
  host: { '[style.--cols]': 'maze().width', '[style.--rows]': 'maze().height' },
  template: `
    <div
      class="board"
      role="grid"
      [attr.aria-label]="'Maze, ' + maze().width + ' by ' + maze().height"
    >
      @for (cell of cells(); track $index) {
        <div class="cell" role="gridcell" [style]="cell.tile" [attr.aria-label]="describe(cell)">
          @if (cell.sprite) {
            <span
              class="sprite"
              [class.sprite--flip]="cell.occupant === 'hero' && facing() === 'left'"
              [style]="cell.sprite"
            ></span>
          }
        </div>
      }
    </div>
  `,
  styles: `
    :host { display: block; }
    .board {
      display: grid;
      grid-template-columns: repeat(var(--cols), 1fr);
      aspect-ratio: var(--cols) / var(--rows);
      width: 100%;
      image-rendering: auto;
    }
    .cell {
      position: relative;
      width: 100%;
      aspect-ratio: 1;
      background-size: cover;
      background-position: center;
      background-repeat: no-repeat;
    }
    .sprite { position: absolute; inset: -8% -4% 4% -4%; pointer-events: none; filter: drop-shadow(0 3px 2px rgba(0,0,0,.55)); }
    .sprite--flip { transform: scaleX(-1); }
  `,
})
export class MazeBoard {
  private readonly sprites = inject(SpritesheetService);

  readonly maze = input.required<MazeDto>();
  readonly hero = input.required<Position>();
  readonly enemies = input<EnemyDto[]>([]);
  readonly gems = input<GemDto[]>([]);
  readonly facing = input<Facing>('down');
  readonly theme = input<BoardTheme>('pharaonic');
  /** Difficulty id from the server (EASY | MEDIUM | HARD); picks the enemy skin. */
  readonly level = input<string>('EASY');
  /** True once the game is lost: the hero plays the death animation. */
  readonly lost = input(false);

  /** Deterministic floor variation so rocks stay put between renders. */
  private floorTile(x: number, y: number): UiTile {
    return FLOORS[(x * 7919 + y * 6553 + x * y) % FLOORS.length];
  }

  /** Tiles change only with the maze or theme, so they are built separately from occupants. */
  private readonly tiles = computed<SpriteStyle[][]>(() => {
    const maze = this.maze();

    return maze.cells.map((row, y) =>
      row.map((type, x): SpriteStyle => {
        switch (type) {
          case 'WALL': return uiTile('wall');
          case 'ENTRANCE': return uiTile('entrance');
          case 'EXIT': return uiTile('exit');
          case 'WELL': return uiTile('well');
          case 'LOOPHOLE': return uiTile('loophole');
          default: return uiTile(this.floorTile(x, y));
        }
      }),
    );
  });

  protected readonly cells = computed<BoardCell[]>(() => {
    const maze = this.maze();
    const tiles = this.tiles();
    const hero = this.hero();
    
    const key = (p: Position) => `${p.x},${p.y}`;
    const enemyAt = new Set(this.enemies().map((e) => key(e.position)));
    const gemAt = new Set(this.gems().map((g) => key(g.position)));
    const heroSprite = this.sprites.style(this.lost() ? 'hero_die' : HERO_SPRITE[this.facing()]);
    const guardian = this.sprites.style(ENEMY_SKIN[this.level().toUpperCase()] ?? 'mummy');
    const gem = this.sprites.style('gem');

    const result: BoardCell[] = [];
    for (let y = 0; y < maze.height; y++) {
      for (let x = 0; x < maze.width; x++) {
        const here = `${x},${y}`;
        let occupant: BoardCell['occupant'] = null;
        let sprite: SpriteStyle | null = null;
        if (hero.x === x && hero.y === y) {
          occupant = 'hero';
          sprite = heroSprite;
        } else if (enemyAt.has(here)) {
          occupant = 'enemy';
          sprite = guardian;
        } else if (gemAt.has(here)) {
          occupant = 'gem';
          sprite = gem;
        }
        result.push({ x, y, type: maze.cells[y][x], tile: tiles[y][x], occupant, sprite });
      }
    }
    return result;
  });

  protected describe(cell: BoardCell): string {
    const what = cell.occupant ? `${cell.occupant} on ` : '';
    return `${what}${cell.type.toLowerCase()} at ${cell.x}, ${cell.y}`;
  }
}
