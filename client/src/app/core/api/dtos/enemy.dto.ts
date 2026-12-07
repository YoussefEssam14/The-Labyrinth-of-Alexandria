import { Position } from '../../../shared/models';

/*
The strategy will be used to determine the behavior of the enemy.
and show in the client side some effects according to the strategy.
*/
export type Strategy = "RANDOM" | "GREEDY" | "A*";
export interface EnemyDto {
  id: number;
  strategy: Strategy;
  position: Position;
}
