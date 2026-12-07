import { Enemy } from './enemy';
import { GameStatus } from './game-status';
import { Gem } from './gem';
import { Hero } from './hero';
import { Maze } from './maze';

export interface GameState {
  maze: Maze;
  hero: Hero;
  enemies: Enemy[];
  gems: Gem[];
  turn: number;
  status: GameStatus;
  startedAt: Date;
}
