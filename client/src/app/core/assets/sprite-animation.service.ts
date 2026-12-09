import { Injectable } from '@angular/core';

import {
    Observable,
    timer,
    map,
    takeWhile
} from 'rxjs';

import {
    SPRITE_ANIMATIONS
} from './sprite-manifest';


@Injectable({
    providedIn: 'root'
})
export class SpriteAnimationService {

    play(animationName: string): Observable<string> {

        const animation = SPRITE_ANIMATIONS[animationName];

        if (!animation) {
            throw new Error(
                `Animation not found: ${animationName}`
            );
        }

        if (animation.frames.length === 0) {
            throw new Error(
                `Animation has no frames: ${animationName}`
            );
        }

        return timer(0, animation.frameDurationMs).pipe(

            takeWhile(index =>
                animation.loop ||
                index < animation.frames.length
            ),

            map(index => {

                const frameIndex = animation.loop
                    ? index % animation.frames.length
                    : index;

                return animation.frames[frameIndex];

            })

        );

    }

}