import { Injectable, signal } from '@angular/core';
import { SPRITE_FRAMES, THEME_ATLASES } from './sprite-manifest';
import { MazeTheme, SpriteAtlasDefinition, SpriteFrame } from './sprite.types';

@Injectable({
  providedIn: 'root',
})
export class SpriteAtlasService {
  readonly activeTheme = signal<MazeTheme>('alexandria');

  setTheme(theme: MazeTheme): void {
    this.activeTheme.set(theme);
  }

  getFrame(key: string, theme: MazeTheme = this.activeTheme()): SpriteFrame {
    const definition = SPRITE_FRAMES[key] ?? SPRITE_FRAMES['tile-floor'];
    const atlas = THEME_ATLASES[theme];

    const x = definition.col * atlas.frameWidth;
    const y = definition.row * atlas.frameHeight;
    const xPercent = atlas.columns > 1 ? (definition.col / (atlas.columns - 1)) * 100 : 0;
    const yPercent = atlas.rows > 1 ? (definition.row / (atlas.rows - 1)) * 100 : 0;

    return {
      imageUrl: atlas.imageUrl,
      width: atlas.frameWidth,
      height: atlas.frameHeight,
      backgroundPosition: `-${x}px -${y}px`,
      backgroundSize: `${atlas.columns * 100}% ${atlas.rows * 100}%`,
      backgroundPositionPercent: `${xPercent}% ${yPercent}%`,
    };
  }

  getCompassFrame(bearingDegrees: number, theme: MazeTheme = this.activeTheme()): SpriteFrame {
    const normalized = ((bearingDegrees % 360) + 360) % 360;
    const sector = Math.round(normalized / 22.5) % 16;
    return this.getFrame(`compass-${sector}`, theme);
  }

  getAtlas(theme: MazeTheme = this.activeTheme()): SpriteAtlasDefinition {
    return THEME_ATLASES[theme];
  }

  hasFrame(key: string): boolean {
    return key in SPRITE_FRAMES;
  }

  getAllFrames(): string[] {
    return Object.keys(SPRITE_FRAMES);
  }
}
