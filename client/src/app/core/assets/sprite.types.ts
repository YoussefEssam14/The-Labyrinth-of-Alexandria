export interface SpriteAtlasDefinition {
    imageUrl: string;
    frameWidth: number;
    frameHeight: number;
    columns: number;
}

export interface SpriteFrameDefinition {
    atlas: string;
    index: number;
}

export interface SpriteFrame {
    imageUrl: string;
    width: number;
    height: number;
    backgroundPosition: string;
}

export interface SpriteAnimationDefinition {
    frames: string[];
    frameDurationMs: number;
    loop: boolean;
}