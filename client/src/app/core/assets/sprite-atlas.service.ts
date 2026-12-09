import { Injectable } from '@angular/core';

import { SpriteFrame } from './sprite.types';

import { SPRITE_FRAMES,SPRITE_ATLASES } from './sprite-manifest';


@Injectable({
    providedIn: 'root'
})
export class SpriteAtlasService {

    getFrame(key: string): SpriteFrame {

        const definition =
            SPRITE_FRAMES[key] ??
            SPRITE_FRAMES['tile-floor'];

        if (!definition) {
            throw new Error('Default sprite tile-floor is missing');
        }

        const atlas = SPRITE_ATLASES[definition.atlas];

        if (!atlas) {
            throw new Error(
                `Atlas not found: ${definition.atlas}`
            );
        }

        const column = definition.index % atlas.columns;

        const row = Math.floor(
            definition.index / atlas.columns
        );

        const x = column * atlas.frameWidth;

        const y = row * atlas.frameHeight;

        return {

            imageUrl: atlas.imageUrl,

            width: atlas.frameWidth,

            height: atlas.frameHeight,

            backgroundPosition: `-${x}px -${y}px`

        };

    }


    hasFrame(key: string): boolean {
        return key in SPRITE_FRAMES;
    }


    getAllFrames(): string[] {
        return Object.keys(SPRITE_FRAMES);
    }

}