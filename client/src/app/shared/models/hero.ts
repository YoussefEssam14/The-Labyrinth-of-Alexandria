import { Position } from './position';

export const INITIAL_HERO_LIVES = 3;
export const MAX_HERO_LIVES = 5;

export interface Hero {
  position: Position;
  lives: number;
  gemsCollected: number;
  arrivedByLoophole : boolean;
}
