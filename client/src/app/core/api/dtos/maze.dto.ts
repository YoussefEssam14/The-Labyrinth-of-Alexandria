import { CellType, Position } from '../../../shared/models';

export interface MazeDto {
  width: number;
  height: number;
  cells: CellType[][];
  entrance: Position;
  exits: Position[];
}
export interface MazeSummaryDto{
  id : number;
  name : string;
  width : number;
  height : number;
}
