import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MazeDto } from '../../../core/api/dtos';
import {
  THEME_PALETTES_3D,
  TILE_SIZE,
  enemyVariantOrder,
  facingToYaw,
  gridToWorld,
  overviewCameraFrame,
  relativeDirectionForFirstPerson,
  shortestAngleDelta,
} from './maze-3d.utils';
import { MazeBoard3d } from './maze-board-3d';

const SAMPLE_MAZE: MazeDto = {
  width: 3,
  height: 3,
  cells: [
    ['WALL', 'WALL', 'WALL'],
    ['WALL', 'ENTRANCE', 'EXIT'],
    ['WALL', 'WALL', 'WALL'],
  ],
  entrance: { x: 1, y: 1 },
  exits: [{ x: 2, y: 1 }],
};

describe('maze-3d.utils', () => {
  it('maps grid coordinates to centered world positions', () => {
    expect(gridToWorld({ x: 0, y: 0 })).toEqual({ x: 0, z: 0 });
    expect(gridToWorld({ x: 2, y: 3 })).toEqual({ x: 2 * TILE_SIZE, z: 3 * TILE_SIZE });
  });

  it('maps cardinal facings to expected Three.js yaws', () => {
    expect(facingToYaw('down')).toBe(0);
    expect(facingToYaw('up')).toBe(Math.PI);
    expect(facingToYaw('right')).toBe(Math.PI / 2);
    expect(facingToYaw('left')).toBe(-Math.PI / 2);
  });

  it('computes shortest signed angle delta across pi wraparound', () => {
    const delta = shortestAngleDelta(Math.PI * 0.9, -Math.PI * 0.9);
    expect(delta).toBeCloseTo(Math.PI * 0.2, 5);
  });

  it('maps 1st-person directional input across all facings', () => {
    expect(relativeDirectionForFirstPerson('UP', 'up')).toBe('UP');
    expect(relativeDirectionForFirstPerson('LEFT', 'up')).toBe('LEFT');
    expect(relativeDirectionForFirstPerson('UP', 'right')).toBe('RIGHT');
    expect(relativeDirectionForFirstPerson('LEFT', 'right')).toBe('UP');
    expect(relativeDirectionForFirstPerson('RIGHT', 'right')).toBe('DOWN');
    expect(relativeDirectionForFirstPerson('DOWN', 'right')).toBe('LEFT');
    expect(relativeDirectionForFirstPerson('UP', 'down')).toBe('DOWN');
    expect(relativeDirectionForFirstPerson('LEFT', 'down')).toBe('RIGHT');
    expect(relativeDirectionForFirstPerson('UP', 'left')).toBe('LEFT');
    expect(relativeDirectionForFirstPerson('RIGHT', 'left')).toBe('UP');
  });

  it('defines palettes for all four shipped themes and enemy orders for each difficulty', () => {
    expect(Object.keys(THEME_PALETTES_3D)).toEqual(['pharaonic', 'alexandria', 'greek', 'wwi']);
    expect(enemyVariantOrder('EASY')[0]).toBe('minion');
    expect(enemyVariantOrder('MEDIUM')[0]).toBe('warrior');
    expect(enemyVariantOrder('HARD')[0]).toBe('mage');
  });

  it('frames the whole maze for the top-down and isometric overview cameras', () => {
    const centerX = ((12 - 1) * TILE_SIZE) / 2;

    const top = overviewCameraFrame(12, 10, 'top-down', 1.6);
    expect(top.position.x).toBeCloseTo(centerX, 5);
    expect(top.position.y).toBeGreaterThan(0);
    expect(top.target.y).toBe(0);
    expect(top.fov).toBeGreaterThan(0);

    const iso = overviewCameraFrame(12, 10, 'isometric', 1.6);
    expect(iso.position.y).toBeGreaterThan(0);
    expect(iso.position.y).toBeLessThan(top.position.y);
    expect(iso.position.x).not.toBeCloseTo(centerX, 1);
  });

  it('guards overview framing against a zero aspect ratio', () => {
    const frame = overviewCameraFrame(12, 12, 'isometric', 0);
    expect(Number.isFinite(frame.position.y)).toBe(true);
    expect(frame.position.y).toBeGreaterThan(0);
  });
});

describe('MazeBoard3d', () => {
  let fixture: ComponentFixture<MazeBoard3d>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [MazeBoard3d] }).compileComponents();
    fixture = TestBed.createComponent(MazeBoard3d);
    fixture.componentRef.setInput('maze', SAMPLE_MAZE);
    fixture.componentRef.setInput('hero', { x: 1, y: 1 });
    fixture.detectChanges();
  });

  it('mounts cleanly in jsdom even when WebGL is unavailable', () => {
    expect(fixture.componentInstance).toBeTruthy();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('canvas.canvas-3d')).toBeTruthy();
  });
});
