import { Position } from './position';

export interface Hud {
  lives: number;
  position: Position;
  turn: number;
  gemsCollected: number;
  levelId: string;
  exitBearingDegrees: number;
}
