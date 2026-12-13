import { Direction, Position } from '../../../shared/models';
import { MazeTheme } from '../../../core/assets/sprite.types';
import { Facing } from '../maze-board/maze-board';

/** World-space width and depth of one maze grid cell (meters). */
export const TILE_SIZE = 2.0;

/** Wall height chosen so elevated 3rd-person sightlines always clear south walls. */
export const WALL_HEIGHT = 2.2;

/** Target heights (meters) used to normalize imported character and prop meshes. */
export const HERO_HEIGHT = 1.45;
export const ENEMY_HEIGHT = 1.5;

/** Camera/board view modes available from the bottom toggle bar. */
export type CameraViewMode =
  | 'first-person'
  | 'third-person'
  | 'close-up'
  | 'isometric'
  | 'top-down'
  | '2d';
export type Camera3dMode = Exclude<CameraViewMode, '2d'>;

/** Theme-tuned color palette for atmospheric lighting, fog, and procedural flagstones. */
export interface ThemePalette3D {
  background: number;
  fog: number;
  hemiSky: number;
  hemiGround: number;
  torchLight: number;
  floorBase: string;
  floorStone: string;
  floorGrout: string;
  wallTop: number;
  accentGold: number;
  portalCyan: number;
  wellGlow: number;
}

/** Lighting and surface palettes matching each shipped labyrinth theme. */
export const THEME_PALETTES_3D: Record<MazeTheme, ThemePalette3D> = {
  pharaonic: {
    background: 0x0d0906,
    fog: 0x120c07,
    hemiSky: 0xffe4b8,
    hemiGround: 0x3b2817,
    torchLight: 0xffa64d,
    floorBase: '#5d462b',
    floorStone: '#6f5536',
    floorGrout: '#271b0f',
    wallTop: 0x2a1d11,
    accentGold: 0xf4c45d,
    portalCyan: 0x35e0d5,
    wellGlow: 0x1da8a0,
  },
  alexandria: {
    background: 0x0d0b08,
    fog: 0x14100b,
    hemiSky: 0xfff0d2,
    hemiGround: 0x423526,
    torchLight: 0xffb35c,
    floorBase: '#6b5a42',
    floorStone: '#7d6a50',
    floorGrout: '#2d2419',
    wallTop: 0x2c2319,
    accentGold: 0xeac26b,
    portalCyan: 0x42e8e0,
    wellGlow: 0x26b2ba,
  },
  greek: {
    background: 0x0b0c0d,
    fog: 0x131416,
    hemiSky: 0xedf2ff,
    hemiGround: 0x3d3b34,
    torchLight: 0xffb86c,
    floorBase: '#68655a',
    floorStone: '#7a776b',
    floorGrout: '#2a2822',
    wallTop: 0x2d2b25,
    accentGold: 0xe3ca78,
    portalCyan: 0x4ce4ff,
    wellGlow: 0x2cb0c8,
  },
  wwi: {
    background: 0x090807,
    fog: 0x110f0d,
    hemiSky: 0xd9cbb8,
    hemiGround: 0x2e261e,
    torchLight: 0xff9b42,
    floorBase: '#3d3328',
    floorStone: '#4b3f32',
    floorGrout: '#19140f',
    wallTop: 0x211b14,
    accentGold: 0xc9a354,
    portalCyan: 0x34d1c6,
    wellGlow: 0x1f8e88,
  },
};

/** Converts 2D maze grid coordinates (x, y) into centered 3D world coordinates (x, z). */
export function gridToWorld(pos: Position): { x: number; z: number } {
  return {
    x: pos.x * TILE_SIZE,
    z: pos.y * TILE_SIZE,
  };
}

/** Maps hero facing direction to Y-axis yaw (radians) assuming +Z forward in local glTF space. */
export function facingToYaw(facing: Facing): number {
  switch (facing) {
    case 'down':
      return 0;
    case 'up':
      return Math.PI;
    case 'right':
      return Math.PI / 2;
    case 'left':
      return -Math.PI / 2;
  }
}

/** Signed shortest angular difference in [-pi, pi] from current to target yaw. */
export function shortestAngleDelta(current: number, target: number): number {
  return Math.atan2(Math.sin(target - current), Math.cos(target - current));
}

const FIRST_PERSON_MAP: Record<Facing, Record<Direction, Direction>> = {
  up: { UP: 'UP', DOWN: 'DOWN', LEFT: 'LEFT', RIGHT: 'RIGHT' },
  down: { UP: 'DOWN', DOWN: 'UP', LEFT: 'RIGHT', RIGHT: 'LEFT' },
  right: { UP: 'RIGHT', DOWN: 'LEFT', LEFT: 'UP', RIGHT: 'DOWN' },
  left: { UP: 'LEFT', DOWN: 'RIGHT', LEFT: 'DOWN', RIGHT: 'UP' },
};

/** Maps WASD / arrow key input relative to hero facing into cardinal backend movement directions. */
export function relativeDirectionForFirstPerson(input: Direction, facing: Facing): Direction {
  return FIRST_PERSON_MAP[facing][input];
}

/** Overview cameras that frame the whole maze instead of following the hero. */
export type OverviewCameraMode = Extract<CameraViewMode, 'top-down' | 'isometric'>;

/** World-space placement for an overview camera. */
export interface OverviewCameraFrame {
  position: { x: number; y: number; z: number };
  target: { x: number; y: number; z: number };
  fov: number;
}

const OVERVIEW_FOV_DEG = 46;

/** Pulls the overview cameras closer than the conservative bounding-sphere fit. */
const OVERVIEW_ZOOM = 0.87;

/**
 * Frames the entire maze for the top-down or isometric overview camera.
 *
 * Uses the maze's bounding sphere so the whole board stays visible at any
 * aspect ratio, with a little extra room so the surrounding courtyard shows.
 */
export function overviewCameraFrame(
  width: number,
  height: number,
  mode: OverviewCameraMode,
  aspect: number,
): OverviewCameraFrame {
  const safeAspect = Number.isFinite(aspect) && aspect > 0 ? aspect : 1;
  const worldWidth = width * TILE_SIZE;
  const worldDepth = height * TILE_SIZE;
  const centerX = ((width - 1) * TILE_SIZE) / 2;
  const centerZ = ((height - 1) * TILE_SIZE) / 2;

  const vFov = (OVERVIEW_FOV_DEG * Math.PI) / 180;
  const hFov = 2 * Math.atan(Math.tan(vFov / 2) * safeAspect);
  const radius = 0.5 * Math.hypot(worldWidth, worldDepth) + TILE_SIZE * 2;
  const distance = (radius / Math.sin(Math.min(vFov, hFov) / 2)) * OVERVIEW_ZOOM;

  if (mode === 'top-down') {
    return {
      // Tiny z-offset keeps `lookAt` stable when looking straight down.
      position: { x: centerX, y: distance, z: centerZ + distance * 0.001 },
      target: { x: centerX, y: 0, z: centerZ },
      fov: OVERVIEW_FOV_DEG,
    };
  }

  const elevation = (52 * Math.PI) / 180;
  const azimuth = Math.PI / 4;
  const horizontal = Math.cos(elevation);
  return {
    position: {
      x: centerX + Math.sin(azimuth) * horizontal * distance,
      y: Math.sin(elevation) * distance,
      z: centerZ + Math.cos(azimuth) * horizontal * distance,
    },
    target: { x: centerX, y: 0, z: centerZ },
    fov: OVERVIEW_FOV_DEG,
  };
}

/** Orders enemy model variants by difficulty, matching the 2D board's patrol styling. */
export function enemyVariantOrder(level: string): readonly ('minion' | 'warrior' | 'mage')[] {
  switch (level.toUpperCase()) {
    case 'MEDIUM':
      return ['warrior', 'mage', 'minion'];
    case 'HARD':
      return ['mage', 'warrior', 'minion'];
    default:
      return ['minion', 'warrior', 'mage'];
  }
}
