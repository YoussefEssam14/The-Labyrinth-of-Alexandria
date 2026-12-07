import { CellType, Position } from '../../../shared/models';

export interface MazeDto {
  id: number;
  name: string;
  width: number;
  height: number;
  cells: CellType[][];
  entrance: Position;
  exits: Position[];
}
