import { Injectable } from '@angular/core';
import { LABYRINTH_ATLAS, SpriteName } from './labyrinth-atlas';
import { PHARAONIC_TILES,TileName } from './labyrinth-atlas';
/** CSS declarations that draw one sprite as an element's background. */
export type SpriteStyle = Record<string, string>;

const COLS = LABYRINTH_ATLAS.sheetWidth / LABYRINTH_ATLAS.tile;
/** Hi-res painted atlas: let the browser smooth it when it is drawn smaller than 128px. */
const SMOOTH: boolean = LABYRINTH_ATLAS.smooth;
const ROWS = LABYRINTH_ATLAS.sheetHeight / LABYRINTH_ATLAS.tile;

/**
 * @brief Turns atlas animation names into CSS background styles.
 *
 * Positions are percentages, so a sprite scales to any element size.
 * Looping animations are played by CSS (the `sprite-play` keyframes in
 * styles.css) using the custom properties set here, so no timers run in JS.
 * Results are cached: each name/frame pair builds its object once.
 */
@Injectable({ providedIn: 'root' })
export class SpritesheetService {
  private readonly cache = new Map<string, SpriteStyle>();

  /**
   * @brief Style for a sprite.
   * @param name Animation name from the atlas.
   * @param frame Frame to show when the sprite does not animate (fps 0 or a
   *   single frame), e.g. a floor variant. Wrapped to the frame count.
   * @returns Background declarations, plus animation variables when the sprite loops.
   */
  style(name: SpriteName, frame = 0): SpriteStyle {
    const key = `${name}:${frame}`;
    const cached = this.cache.get(key);
    if (cached) return cached;

    const anim = LABYRINTH_ATLAS.anims[name];
    const playable = anim.fps > 0 && anim.frames > 1;
    const looping = playable && anim.loop;
    const once = playable && !anim.loop; // e.g. hero_die: plays through, then holds the last frame
    const step = 100 / (COLS - 1);
    const col = looping ? 0 : once ? anim.frames - 1 : ((frame % anim.frames) + anim.frames) % anim.frames;

    const style: SpriteStyle = {
      'background-image': `url(${LABYRINTH_ATLAS.imageUrl})`,
      'background-size': `${COLS * 100}% ${ROWS * 100}%`,
      'background-position': `${col * step}% ${(anim.row / (ROWS - 1)) * 100}%`,
      'background-repeat': 'no-repeat',
      'image-rendering': SMOOTH ? 'auto' : 'pixelated',
    };
    if (looping) {
      style['--sprite-end'] = `${anim.frames * step}%`;
      style['animation'] = `sprite-play ${anim.frames / anim.fps}s steps(${anim.frames}) infinite`;
    } else if (once) {
      style['--sprite-end'] = `${(anim.frames - 1) * step}%`;
      style['animation'] = `sprite-once ${anim.frames / anim.fps}s steps(${anim.frames}, jump-none) 1 forwards`;
    }

    this.cache.set(key, style);
    return style;
  }

  /** @returns Number of frames in an animation (useful for picking variants). */
  frameCount(name: SpriteName): number {
    return LABYRINTH_ATLAS.anims[name].frames;
  }
  /**
 * @brief Style for one frame of the pharaonic tile sheet (frames of any size).
 * @param name Frame name from pharaonic-tiles.ts.
 * @returns Background declarations that scale the frame to fill its element.
 */
  tile(name: TileName): SpriteStyle {
    const key = `tile:${name}`;
    const cached = this.cache.get(key);
    if (cached) return cached;

    const { x, y, w, h } = PHARAONIC_TILES.frames[name];
    const { sheetWidth: W, sheetHeight: H, imageUrl } = PHARAONIC_TILES;

    const style: SpriteStyle = {
      'background-image': `url(${imageUrl})`,
      'background-size': `${(W / w) * 100}% ${(H / h) * 100}%`,
      'background-position': `${(x / (W - w)) * 100}% ${(y / (H - h)) * 100}%`,
      'background-repeat': 'no-repeat',
    };
    this.cache.set(key, style);
    return style;
  }
}