import { Injectable } from '@angular/core';
import { SPRITE_ATLASES, SPRITE_FRAMES } from './sprite-manifest';
import { SpriteAtlasDefinition, SpriteFrame } from './sprite.types';

@Injectable({
  providedIn: 'root',
})
export class SpriteAtlasService {
  getFrame(key: string): SpriteFrame {
    const definition = SPRITE_FRAMES[key] ?? SPRITE_FRAMES['tile-floor'];
    if (!definition) {
      throw new Error('Default sprite tile-floor is missing');
    }

    const atlas = SPRITE_ATLASES[definition.atlas];
    if (!atlas) {
      throw new Error(`Atlas not found: ${definition.atlas}`);
    }

    const column = definition.index % atlas.columns;
    const row = Math.floor(definition.index / atlas.columns);
    const x = column * atlas.frameWidth;
    const y = row * atlas.frameHeight;

    const xPercent = atlas.columns > 1 ? (column / (atlas.columns - 1)) * 100 : 0;
    const yPercent = atlas.rows > 1 ? (row / (atlas.rows - 1)) * 100 : 0;

    return {
      imageUrl: atlas.imageUrl,
      width: atlas.frameWidth,
      height: atlas.frameHeight,
      backgroundPosition: `-${x}px -${y}px`,
      backgroundSize: `${atlas.columns * 100}% ${atlas.rows * 100}%`,
      backgroundPositionPercent: `${xPercent}% ${yPercent}%`,
    };
  }

  getCompassFrame(bearingDegrees: number): SpriteFrame {
    const normalized = ((bearingDegrees % 360) + 360) % 360;
    const sector = Math.round(normalized / 22.5) % 16;
    return this.getFrame(`compass-${sector}`);
  }

  getAtlas(name: string): SpriteAtlasDefinition | undefined {
    return SPRITE_ATLASES[name];
  }

  hasFrame(key: string): boolean {
    return key in SPRITE_FRAMES;
  }

  getAllFrames(): string[] {
    return Object.keys(SPRITE_FRAMES);
  }
}
