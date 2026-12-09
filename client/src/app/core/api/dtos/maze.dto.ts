import { CellType, Position } from '../../../shared/models';

export interface MazeDto {
  width: number;
  height: number;
  cells: CellType[][];
  entrance: Position;
  exits: Position[];
}
export interface MazeDetailsDto{
  id : number;
  name : string;
  width : number;
  height : number;
}
