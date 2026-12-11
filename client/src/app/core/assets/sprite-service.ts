import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';

export type GameTheme =
  | 'greek'
  | 'alexandria'
  | 'wwi'
  | 'pharaonic';

export type SpriteType =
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

interface SpriteCoordinate {
  x: number;
  y: number;
}

@Injectable({
  providedIn: 'root'
})
export class SpriteService {

  private readonly themes: Record<GameTheme, string> = {
    greek: 'assets/sprites/greek.png',
    alexandria: 'assets/sprites/alexandria.png',
    wwi: 'assets/sprites/wwi.png',
    pharaonic: 'assets/sprites/pharaonic.png'
  };

  private readonly coordinates: Record<SpriteType, SpriteCoordinate> = {
    hero:     { x: 0, y: 0 },
    enemy_1:  { x: 128, y: 0 },
    enemy_2:  { x: 256, y: 0 },
    floor:    { x: 384, y: 0 },

    wall:     { x: 0, y: 128 },
    well:     { x: 128, y: 128 },
    loophole: { x: 256, y: 128 },
    entrance: { x: 384, y: 128 },

    exit:     { x: 0, y: 256 },
    gem:      { x: 128, y: 256 },
    compass:  { x: 256, y: 256 },
    heart:    { x: 384, y: 256 }
  };

  private readonly currentThemeSubject =
    new BehaviorSubject<GameTheme>('greek');

  readonly currentTheme$ =
    this.currentThemeSubject.asObservable();

  get currentTheme(): GameTheme {
    return this.currentThemeSubject.value;
  }

  setTheme(theme: GameTheme): void {
    if (this.themes[theme]) {
      this.currentThemeSubject.next(theme);
    }
  }

  getThemeImage(theme: GameTheme = this.currentTheme): string {
    return this.themes[theme];
  }

  getSpriteCoordinates(sprite: SpriteType): SpriteCoordinate {
    return this.coordinates[sprite];
  }

  getSpriteStyle(
    sprite: SpriteType,
    size = 64,
    theme: GameTheme = this.currentTheme
  ): Record<string, string> {

    const position = this.coordinates[sprite];
    const scale = size / 128;

    return {
      width: `${size}px`,
      height: `${size}px`,

      'background-image':
        `url('${this.themes[theme]}')`,

      'background-repeat': 'no-repeat',

      'background-size':
        `${512 * scale}px ${384 * scale}px`,

      'background-position':
        `${-position.x * scale}px ${-position.y * scale}px`,

      'image-rendering': 'pixelated',
      display: 'block',
      'flex-shrink': '0'
    };
  }

  getSpriteUrl(
    sprite: SpriteType,
    theme: GameTheme = this.currentTheme
  ): string {
    const position = this.coordinates[sprite];

    return `${this.themes[theme]}#${position.x},${position.y}`;
  }
}