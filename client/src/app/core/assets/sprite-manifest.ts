import {
    SpriteAtlasDefinition,
    SpriteFrameDefinition,
    SpriteAnimationDefinition
} from './sprite.types';


export const SPRITE_ATLASES: Record<
    string,
    SpriteAtlasDefinition
> = {

    explorer: {
        imageUrl: '/assets/sprites/explorer.png',
        frameWidth: 64,
        frameHeight: 64,
        columns: 4
    },

    environment: {
        imageUrl: '/assets/sprites/environment.png',
        frameWidth: 64,
        frameHeight: 64,
        columns: 8
    },

    enemies: {
        imageUrl: '/assets/sprites/enemies.png',
        frameWidth: 64,
        frameHeight: 64,
        columns: 4
    }

};


export const SPRITE_FRAMES: Record<
    string,
    SpriteFrameDefinition
> = {

    'tile-floor': {
        atlas: 'environment',
        index: 0
    },

    'tile-wall': {
        atlas: 'environment',
        index: 1
    },

    'tile-well': {
        atlas: 'environment',
        index: 2
    },

    'tile-portal': {
        atlas: 'environment',
        index: 3
    },

    'explorer-idle-0': {
        atlas: 'explorer',
        index: 0
    },

    'explorer-idle-1': {
        atlas: 'explorer',
        index: 1
    },

    'explorer-idle-2': {
        atlas: 'explorer',
        index: 2
    },

    'explorer-idle-3': {
        atlas: 'explorer',
        index: 3
    },

    'guardian-0': {
        atlas: 'enemies',
        index: 0
    }

};


export const SPRITE_ANIMATIONS: Record<
    string,
    SpriteAnimationDefinition
> = {

    'explorer-idle': {
        frames: [
            'explorer-idle-0',
            'explorer-idle-1',
            'explorer-idle-2',
            'explorer-idle-3'
        ],
        frameDurationMs: 200,
        loop: true
    }

};