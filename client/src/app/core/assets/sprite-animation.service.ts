import { Injectable, inject } from '@angular/core';
import { Observable, map, takeWhile, timer } from 'rxjs';
import { SpriteAtlasService } from './sprite-atlas.service';
import { SPRITE_ANIMATIONS } from './sprite-manifest';
import { MazeTheme, SpriteFrame } from './sprite.types';

@Injectable({
  providedIn: 'root',
})
export class SpriteAnimationService {
  private readonly atlasService = inject(SpriteAtlasService);

  play(animationName: string): Observable<string> {
    const animation = SPRITE_ANIMATIONS[animationName];
    if (!animation) {
      throw new Error(`Animation not found: ${animationName}`);
    }
    if (animation.frames.length === 0) {
      throw new Error(`Animation has no frames: ${animationName}`);
    }

    return timer(0, animation.frameDurationMs).pipe(
      takeWhile((index) => animation.loop || index < animation.frames.length),
      map((index) => {
        const frameIndex = animation.loop ? index % animation.frames.length : index;
        return animation.frames[frameIndex];
      }),
    );
  }

  playFrames(animationName: string, theme?: MazeTheme): Observable<SpriteFrame> {
    return this.play(animationName).pipe(map((key) => this.atlasService.getFrame(key, theme)));
  }
}
