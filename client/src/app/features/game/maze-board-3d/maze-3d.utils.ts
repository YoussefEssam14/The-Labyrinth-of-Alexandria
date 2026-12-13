import { Direction, Position } from '../../../shared/models';
import { MazeDto } from '../../../core/api/dtos';
import { MazeTheme } from '../../../core/assets/sprite.types';
import { Facing } from '../maze-board/maze-board';

/** World-space width and depth of one maze grid cell (meters). */
export const TILE_SIZE = 2.0;

/** Wall height chosen so elevated 3rd-person sightlines always clear south walls. */
export const WALL_HEIGHT = 2.2;

/** Target heights (meters) used to normalize imported character and prop meshes. */
export const HERO_HEIGHT = 1.45;
export const ENEMY_HEIGHT = 1.5;

/** Zoom multiplier bounds for the scrollable 3rd-person camera (1.0 = default). */
export const THIRD_PERSON_DEFAULT_ZOOM = 1.0;
export const THIRD_PERSON_MIN_ZOOM = 0.52;
export const THIRD_PERSON_MAX_ZOOM = 2.2;

/** Vertical pitch offset bounds (radians) when orbiting 3D cameras with pointer drag. */
export const ORBIT_PITCH_MIN = -0.68;
export const ORBIT_PITCH_MAX = 0.42;
export const FIRST_PERSON_PITCH_LIMIT = 0.52;
export const ORBIT_YAW_SENSITIVITY = 0.0075;
export const ORBIT_PITCH_SENSITIVITY = 0.0055;

/** Camera/board view modes available from the bottom toggle bar. */
export type CameraViewMode =
  | 'first-person'
  | 'third-person'
  | 'close-up'
  | 'isometric'
  | 'top-down'
  | '2d';
export type Camera3dMode = Exclude<CameraViewMode, '2d'>;

/** Fog intensity options selectable in 3D view. */
export type FogMode = 'tomb' | 'light' | 'off';

/** Rendering quality presets for the 3D post-processing, lighting, & shadow pipeline. */
export type GraphicsQuality = 'ultra' | 'medium' | 'low';

/** Playable themed 3D hero characters. */
export type HeroSkin = MazeTheme;
export type HeroSkinSelection = 'auto' | HeroSkin;

export const HERO_SKIN_OPTIONS: readonly { id: HeroSkinSelection; label: string }[] = [
  { id: 'auto', label: 'Hero: Auto (Theme)' },
  { id: 'pharaonic', label: 'Pharaonic Explorer' },
  { id: 'alexandria', label: 'Alexandria Scholar' },
  { id: 'greek', label: 'Athenian Champion' },
  { id: 'wwi', label: 'WWI Trench Scout' },
];

/** Theme-tuned color palette for atmospheric lighting, fog, and procedural surfaces. */
export interface ThemePalette3D {
  background: number;
  fog: number;
  fogDensity: number;
  hemiSky: number;
  hemiGround: number;
  hemiIntensity: number;
  dirColor: number;
  torchLight: number;
  floorBase: string;
  floorStone: string;
  floorGrout: string;
  wallTop: number;
  accentGold: number;
  portalCyan: number;
  wellGlow: number;
  particleColor: number;
  isRain: boolean;
}

/** Lighting and surface palettes matching each shipped labyrinth theme. */
export const THEME_PALETTES_3D: Record<MazeTheme, ThemePalette3D> = {
  pharaonic: {
    background: 0x050302,
    fog: 0x070403,
    fogDensity: 0.072,
    hemiSky: 0x7c6e85,
    hemiGround: 0x120a05,
    hemiIntensity: 0.16,
    dirColor: 0x7e92c4,
    torchLight: 0xff8a2b,
    floorBase: '#5d462b',
    floorStone: '#6f5536',
    floorGrout: '#271b0f',
    wallTop: 0x160e08,
    accentGold: 0xf4c45d,
    portalCyan: 0x35e0d5,
    wellGlow: 0x1da8a0,
    particleColor: 0xffcf7a,
    isRain: false,
  },
  alexandria: {
    background: 0x050506,
    fog: 0x080709,
    fogDensity: 0.066,
    hemiSky: 0x8a92a8,
    hemiGround: 0x14100b,
    hemiIntensity: 0.18,
    dirColor: 0x8ea4d6,
    torchLight: 0xff9a3c,
    floorBase: '#6b5a42',
    floorStone: '#7d6a50',
    floorGrout: '#2d2419',
    wallTop: 0x18130d,
    accentGold: 0xeac26b,
    portalCyan: 0x42e8e0,
    wellGlow: 0x26b2ba,
    particleColor: 0xffdca0,
    isRain: false,
  },
  greek: {
    background: 0x050608,
    fog: 0x080a0e,
    fogDensity: 0.064,
    hemiSky: 0x909eb8,
    hemiGround: 0x151513,
    hemiIntensity: 0.2,
    dirColor: 0x9ab2e6,
    torchLight: 0xffa452,
    floorBase: '#68655a',
    floorStone: '#7a776b',
    floorGrout: '#2a2822',
    wallTop: 0x191815,
    accentGold: 0xe3ca78,
    portalCyan: 0x4ce4ff,
    wellGlow: 0x2cb0c8,
    particleColor: 0xffe8ba,
    isRain: false,
  },
  wwi: {
    background: 0x040505,
    fog: 0x070909,
    fogDensity: 0.082,
    hemiSky: 0x6f7c84,
    hemiGround: 0x0e0c09,
    hemiIntensity: 0.14,
    dirColor: 0x708698,
    torchLight: 0xff8228,
    floorBase: '#3d3328',
    floorStone: '#4b3f32',
    floorGrout: '#19140f',
    wallTop: 0x120f0b,
    accentGold: 0xc9a354,
    portalCyan: 0x34d1c6,
    wellGlow: 0x1f8e88,
    particleColor: 0x9eb4c2,
    isRain: true,
  },
};

/** Converts 2D maze grid coordinates (x, y) into centered 3D world coordinates (x, z). */
export function gridToWorld(pos: Position): { x: number; z: number } {
  return {
    x: pos.x * TILE_SIZE,
    z: pos.y * TILE_SIZE,
  };
}

/** Converts a 3D world floor point (x, z) back to its nearest maze grid coordinate. */
export function worldToGrid(x: number, z: number): Position {
  return {
    x: Math.round(x / TILE_SIZE),
    y: Math.round(z / TILE_SIZE),
  };
}

/** Returns the exponential fog density multiplier for the chosen fog mode. */
export function fogDensityMultiplier(mode: FogMode): number {
  switch (mode) {
    case 'off':
      return 0;
    case 'light':
      return 0.42;
    default:
      return 1.0;
  }
}

/**
 * Resolves a single cardinal movement step from the hero toward a left-clicked floor tile.
 * Returns null if the clicked tile is out of bounds, a wall, or the hero's current tile.
 */
export function directionFromClickedTile(
  hero: Position,
  target: Position,
  maze: MazeDto,
): Direction | null {
  if (target.x < 0 || target.x >= maze.width || target.y < 0 || target.y >= maze.height) {
    return null;
  }
  if (maze.cells[target.y]?.[target.x] === 'WALL') {
    return null;
  }
  const dx = target.x - hero.x;
  const dy = target.y - hero.y;
  if (dx === 0 && dy === 0) {
    return null;
  }

  const isWalkable = (dir: Direction): boolean => {
    const nx = hero.x + (dir === 'RIGHT' ? 1 : dir === 'LEFT' ? -1 : 0);
    const ny = hero.y + (dir === 'DOWN' ? 1 : dir === 'UP' ? -1 : 0);
    return (
      nx >= 0 && nx < maze.width && ny >= 0 && ny < maze.height && maze.cells[ny]?.[nx] !== 'WALL'
    );
  };

  const horiz: Direction | null = dx > 0 ? 'RIGHT' : dx < 0 ? 'LEFT' : null;
  const vert: Direction | null = dy > 0 ? 'DOWN' : dy < 0 ? 'UP' : null;
  const primary = Math.abs(dx) >= Math.abs(dy) ? horiz : vert;
  const secondary = Math.abs(dx) >= Math.abs(dy) ? vert : horiz;

  if (primary && isWalkable(primary)) return primary;
  if (secondary && isWalkable(secondary)) return secondary;
  return primary ?? secondary;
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

/** Converts an arbitrary 3D world look yaw (radians) to its nearest cardinal grid facing. */
export function yawToFacing(yaw: number): Facing {
  const sx = Math.sin(yaw);
  const sz = Math.cos(yaw);
  if (Math.abs(sx) > Math.abs(sz)) {
    return sx > 0 ? 'right' : 'left';
  }
  return sz > 0 ? 'down' : 'up';
}

/** Signed shortest angular difference in [-pi, pi] from current to target yaw. */
export function shortestAngleDelta(current: number, target: number): number {
  return Math.atan2(Math.sin(target - current), Math.cos(target - current));
}

const CLOCKWISE_FACING: readonly Facing[] = ['up', 'right', 'down', 'left'];

/** Rotates cardinal facing 90 degrees left (-1) or right (+1) for 1st-person look-in-place. */
export function turnFacing(facing: Facing, delta: -1 | 1): Facing {
  const idx = CLOCKWISE_FACING.indexOf(facing);
  return CLOCKWISE_FACING[(idx + delta + 4) % 4];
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

/** Clamps a 3rd-person camera zoom multiplier to safe visual bounds. */
export function clampThirdPersonZoom(zoom: number): number {
  if (!Number.isFinite(zoom)) return THIRD_PERSON_DEFAULT_ZOOM;
  return Math.min(THIRD_PERSON_MAX_ZOOM, Math.max(THIRD_PERSON_MIN_ZOOM, zoom));
}

/**
 * Applies a browser WheelEvent delta to the 3rd-person camera zoom multiplier.
 * Scroll down (positive deltaY) zooms out; scroll up (negative deltaY) zooms in.
 */
export function applyThirdPersonWheelZoom(
  currentZoom: number,
  deltaY: number,
  deltaMode = 0,
): number {
  if (!Number.isFinite(deltaY) || deltaY === 0) {
    return clampThirdPersonZoom(currentZoom);
  }
  const pixels = deltaMode === 1 ? deltaY * 24 : deltaMode === 2 ? deltaY * 120 : deltaY;
  const clampedDelta = Math.sign(pixels) * Math.min(Math.abs(pixels), 140);
  const factor = 1 + clampedDelta * 0.0014;
  return clampThirdPersonZoom(currentZoom * factor);
}

/** Clamps a vertical camera pitch offset within safe visual limits. */
export function clampOrbitPitch(
  pitch: number,
  minPitch = ORBIT_PITCH_MIN,
  maxPitch = ORBIT_PITCH_MAX,
): number {
  if (!Number.isFinite(pitch)) return 0;
  return Math.min(maxPitch, Math.max(minPitch, pitch));
}

/**
 * Applies a pointer drag delta (pixels) to continuous 360-degree camera yaw and clamped pitch.
 * Yaw is left unclamped so smooth damping never jumps across the +/-pi seam.
 */
export function applyCameraOrbitDrag(
  currentYaw: number,
  currentPitch: number,
  deltaX: number,
  deltaY: number,
  minPitch = ORBIT_PITCH_MIN,
  maxPitch = ORBIT_PITCH_MAX,
): { yaw: number; pitch: number } {
  const safeYaw = Number.isFinite(currentYaw) ? currentYaw : 0;
  const safePitch = Number.isFinite(currentPitch) ? currentPitch : 0;
  const dx = Number.isFinite(deltaX) ? deltaX : 0;
  const dy = Number.isFinite(deltaY) ? deltaY : 0;
  return {
    yaw: safeYaw - dx * ORBIT_YAW_SENSITIVITY,
    pitch: clampOrbitPitch(safePitch + dy * ORBIT_PITCH_SENSITIVITY, minPitch, maxPitch),
  };
}
