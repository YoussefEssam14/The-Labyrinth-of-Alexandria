export interface SpriteAtlasDefinition {
  imageUrl: string;
  frameWidth: number;
  frameHeight: number;
  columns: number;
  rows: number;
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
  backgroundSize: string;
  backgroundPositionPercent: string;
}

export interface SpriteAnimationDefinition {
  frames: string[];
  frameDurationMs: number;
  loop: boolean;
}
