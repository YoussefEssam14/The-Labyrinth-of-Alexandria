import { Cell } from './cell';
import { Position } from './position';

export interface Maze {
  id: number;
  name: string;
  width: number;
  height: number;
  cells: Cell[][];
  entrance: Position;
  exits: Position[];
}
