import { Position } from '../../../shared/models';

export interface HudDto {
  lives: number;
  position: Position;
  turn: number;
  gemsCollected: number;
  levelId: string;
  exitBearingDegrees: number;
}
