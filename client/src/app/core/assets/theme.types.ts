export type BoardTheme =
  | 'classic'
  | 'pharaonic'
  | 'greek'
  | 'library';

export type SpriteName =
  | 'hero'
  | 'enemy_1'
  | 'enemy_2'
  | 'floor'
  | 'wall'
  | 'well'
  | 'loophole'
  | 'entrance'
  | 'exit'
  | 'gem'
  | 'compass'
  | 'heart';

export interface SpriteCoordinate {
  x: number;
  y: number;
}