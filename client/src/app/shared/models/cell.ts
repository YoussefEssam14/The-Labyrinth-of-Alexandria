import { Position } from './position';

export type CellType = 'WALL' | 'LOOPHOLE' | 'ENTRANCE' | 'EXIT' | 'WELL' | 'FLOOR';

export interface Cell {
  type: CellType;
  partner?: Position;
}