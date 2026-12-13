import * as THREE from 'three';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MazeDto } from '../../../core/api/dtos';
import { MazeTheme } from '../../../core/assets/sprite.types';
import {
  HERO_SKIN_OPTIONS,
  ORBIT_PITCH_MAX,
  ORBIT_PITCH_MIN,
  THEME_PALETTES_3D,
  THIRD_PERSON_DEFAULT_ZOOM,
  THIRD_PERSON_MAX_ZOOM,
  THIRD_PERSON_MIN_ZOOM,
  TILE_SIZE,
  applyCameraOrbitDrag,
  applyThirdPersonWheelZoom,
  clampOrbitPitch,
  clampThirdPersonZoom,
  directionFromClickedTile,
  enemyVariantOrder,
  facingToYaw,
  fogDensityMultiplier,
  gridToWorld,
  relativeDirectionForFirstPerson,
  shortestAngleDelta,
  turnFacing,
  worldToGrid,
  yawToFacing,
} from './maze-3d.utils';
import {
  THEME_ENEMY_BLUEPRINTS,
  THEME_HERO_BLUEPRINTS,
  buildAlexandriaRaiderVisual,
  buildAlexandriaScholarHeroVisual,
  buildGoldenAutomatonVisual,
  buildGuardianFloorDecal,
  buildThemeGem,
  buildThemeLoophole,
  buildThemeWell,
  buildWwiSoldierVisual,
} from './maze-3d-theme-props';
import {
  buildThemeEntrance,
  buildThemeExit,
  buildWwiCorridorProp,
  buildWwiWallLantern,
} from './maze-3d-architecture';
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

  it('maps cardinal facings to expected Three.js yaws and converts arbitrary yaw back cleanly', () => {
    expect(facingToYaw('down')).toBe(0);
    expect(facingToYaw('up')).toBe(Math.PI);
    expect(facingToYaw('right')).toBe(Math.PI / 2);
    expect(facingToYaw('left')).toBe(-Math.PI / 2);

    expect(yawToFacing(0)).toBe('down');
    expect(yawToFacing(Math.PI / 2)).toBe('right');
    expect(yawToFacing(Math.PI)).toBe('up');
    expect(yawToFacing(-Math.PI / 2)).toBe('left');
    expect(yawToFacing(Math.PI * 2 + 0.1)).toBe('down');
    expect(yawToFacing(-Math.PI * 1.5)).toBe('right');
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

  it('rotates facing left and right cleanly for 1st-person look-in-place', () => {
    expect(turnFacing('up', 1)).toBe('right');
    expect(turnFacing('right', 1)).toBe('down');
    expect(turnFacing('up', -1)).toBe('left');
    expect(turnFacing('left', -1)).toBe('down');
  });

  it('defines palettes for all four shipped themes and enemy orders for each difficulty', () => {
    expect(Object.keys(THEME_PALETTES_3D)).toEqual(['pharaonic', 'alexandria', 'greek', 'wwi']);
    expect(enemyVariantOrder('EASY')[0]).toBe('minion');
    expect(enemyVariantOrder('MEDIUM')[0]).toBe('warrior');
    expect(enemyVariantOrder('HARD')[0]).toBe('mage');
  });

  it('clamps and applies mouse-wheel zoom smoothly for 3rd-person view', () => {
    expect(clampThirdPersonZoom(0.1)).toBe(THIRD_PERSON_MIN_ZOOM);
    expect(clampThirdPersonZoom(9.5)).toBe(THIRD_PERSON_MAX_ZOOM);
    expect(clampThirdPersonZoom(Number.NaN)).toBe(THIRD_PERSON_DEFAULT_ZOOM);

    const zoomedOut = applyThirdPersonWheelZoom(1.0, 100);
    expect(zoomedOut).toBeGreaterThan(1.0);
    expect(zoomedOut).toBeLessThanOrEqual(THIRD_PERSON_MAX_ZOOM);

    const zoomedIn = applyThirdPersonWheelZoom(1.0, -100);
    expect(zoomedIn).toBeLessThan(1.0);
    expect(zoomedIn).toBeGreaterThanOrEqual(THIRD_PERSON_MIN_ZOOM);

    // Line-mode wheel events (Firefox) also zoom cleanly.
    expect(applyThirdPersonWheelZoom(1.0, 3, 1)).toBeGreaterThan(1.0);
  });

  it('supports continuous 360-degree camera orbit drag with clamped pitch', () => {
    // Full 360-degree drag should spin continuously beyond +/-2*pi without snapping.
    const fullTurn = applyCameraOrbitDrag(0, 0, -1000, 0);
    expect(fullTurn.yaw).toBeGreaterThan(Math.PI * 2);

    // Pitch stays safely clamped within [ORBIT_PITCH_MIN, ORBIT_PITCH_MAX].
    const clampedUp = applyCameraOrbitDrag(0, 0, 0, -5000);
    const clampedDown = applyCameraOrbitDrag(0, 0, 0, 5000);
    expect(clampedUp.pitch).toBe(ORBIT_PITCH_MIN);
    expect(clampedDown.pitch).toBe(ORBIT_PITCH_MAX);
    expect(clampOrbitPitch(Number.NaN)).toBe(0);
  });

  it('converts world coordinates to grid cells, resolves click-to-move direction, and scales fog', () => {
    expect(worldToGrid(2 * TILE_SIZE + 0.3, 3 * TILE_SIZE - 0.2)).toEqual({ x: 2, y: 3 });

    expect(directionFromClickedTile({ x: 1, y: 1 }, { x: 2, y: 1 }, SAMPLE_MAZE)).toBe('RIGHT');
    expect(directionFromClickedTile({ x: 1, y: 1 }, { x: 1, y: 1 }, SAMPLE_MAZE)).toBeNull();
    expect(directionFromClickedTile({ x: 1, y: 1 }, { x: 0, y: 1 }, SAMPLE_MAZE)).toBeNull();

    expect(fogDensityMultiplier('tomb')).toBe(1.0);
    expect(fogDensityMultiplier('light')).toBeCloseTo(0.42, 4);
    expect(fogDensityMultiplier('off')).toBe(0);
    expect(HERO_SKIN_OPTIONS.map((o) => o.id)).toEqual([
      'auto',
      'pharaonic',
      'alexandria',
      'greek',
      'wwi',
    ]);
  });
});

describe('maze-3d-theme-props', () => {
  const themes: MazeTheme[] = ['pharaonic', 'alexandria', 'greek', 'wwi'];

  it('defines distinct theme-matched NPC and Hero blueprints for all four themes', () => {
    for (const t of themes) {
      expect(Object.keys(THEME_ENEMY_BLUEPRINTS[t])).toEqual(['minion', 'warrior', 'mage']);
      expect(THEME_HERO_BLUEPRINTS[t]).toBeTruthy();
    }
    expect(THEME_ENEMY_BLUEPRINTS.pharaonic.mage.style).toBe('pharaonic-anubis');
    expect(THEME_ENEMY_BLUEPRINTS.alexandria.warrior.modelKey).toBe('procedural-raider');
    expect(THEME_ENEMY_BLUEPRINTS.alexandria.mage.modelKey).toBe('procedural-automaton');
    expect(THEME_ENEMY_BLUEPRINTS.greek.warrior.style).toBe('greek-minotaur');
    expect(THEME_ENEMY_BLUEPRINTS.wwi.minion.modelKey).toBe('procedural-wwi');
  });

  it('builds theme-matched gems, wells, teleports, AAA guardians, and themed heroes cleanly without WebGL', () => {
    const dummyTex = new THREE.CanvasTexture(document.createElement('canvas'));
    const sharedGem = new THREE.OctahedronGeometry(0.2);
    const sharedRing = new THREE.TorusGeometry(0.24, 0.02, 6, 12);

    for (const t of themes) {
      const palette = THEME_PALETTES_3D[t];
      const gem = buildThemeGem(t, palette, dummyTex, sharedGem, sharedRing);
      expect(gem.group.children.length).toBeGreaterThanOrEqual(3);

      const well = buildThemeWell(t, { x: 1, y: 1 }, palette, null);
      expect(well.group.children.length).toBeGreaterThan(5);
      expect(well.waterMesh).toBeTruthy();

      const lp = buildThemeLoophole(t, { x: 2, y: 2 }, palette, dummyTex);
      expect(lp.group.children.length).toBeGreaterThan(2);
      expect(lp.animatedRings.length).toBeGreaterThanOrEqual(1);

      const decal = buildGuardianFloorDecal(palette.accentGold, t);
      expect(decal).toBeTruthy();

      const entrance = buildThemeEntrance(t, { x: 1, y: 1 }, palette, null, null, dummyTex);
      expect(entrance.children.length).toBeGreaterThan(4);

      const exit = buildThemeExit(t, { x: 2, y: 1 }, SAMPLE_MAZE, palette, dummyTex);
      expect(exit.children.length).toBeGreaterThan(3);
    }

    const lantern = buildWwiWallLantern(dummyTex, THEME_PALETTES_3D.wwi);
    expect(lantern.group.children.length).toBeGreaterThan(4);
    expect(lantern.flame).toBeTruthy();
    expect(lantern.halo).toBeTruthy();
    expect(buildWwiCorridorProp().children.length).toBeGreaterThanOrEqual(3);

    for (const style of ['wwi-infantry', 'wwi-raider', 'wwi-patrol', 'wwi-scout'] as const) {
      const soldier = buildWwiSoldierVisual(style, dummyTex);
      expect(soldier.root.children.length).toBeGreaterThan(0);
      expect(soldier.rig.leftLeg).toBeTruthy();
      expect(soldier.rig.leftKnee).toBeTruthy();
      expect(soldier.rig.rightArm).toBeTruthy();
      expect(soldier.rig.rightElbow).toBeTruthy();
      if (style === 'wwi-scout') {
        expect(soldier.vfx.flashlight).toBeUndefined();
      } else {
        expect(soldier.vfx.flashlight).toBeTruthy();
        expect(soldier.vfx.flares.length).toBeGreaterThanOrEqual(1);
      }
    }

    const raider = buildAlexandriaRaiderVisual(dummyTex);
    expect(raider.root.children.length).toBeGreaterThan(0);
    expect(raider.rig.leftKnee).toBeTruthy();
    expect(raider.vfx.flares.length).toBe(2);

    const automaton = buildGoldenAutomatonVisual(dummyTex);
    expect(automaton.root.children.length).toBeGreaterThan(0);
    expect(automaton.rig.rightElbow).toBeTruthy();
    expect(automaton.vfx.flares.length).toBe(3);

    const scholar = buildAlexandriaScholarHeroVisual();
    expect(scholar.root.children.length).toBeGreaterThan(0);
    expect(scholar.rig.leftKnee).toBeTruthy();
    expect(scholar.rig.leftElbow).toBeTruthy();

    dummyTex.dispose();
    sharedGem.dispose();
    sharedRing.dispose();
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

  it('mounts cleanly in jsdom even when WebGL is unavailable and accepts ultra/medium/low quality inputs', () => {
    fixture.componentRef.setInput('graphicsQuality', 'medium');
    fixture.componentRef.setInput('lives', 1);
    fixture.detectChanges();
    fixture.componentRef.setInput('graphicsQuality', 'low');
    fixture.detectChanges();
    expect(fixture.componentInstance).toBeTruthy();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('canvas.canvas-3d')).toBeTruthy();
  });

  it('handles wheel zoom and double-click reset only in third-person mode', () => {
    const viewport = (fixture.nativeElement as HTMLElement).querySelector(
      '.viewport-3d',
    ) as HTMLElement;

    const wheelOut = new WheelEvent('wheel', { deltaY: 120, cancelable: true });
    viewport.dispatchEvent(wheelOut);
    expect(wheelOut.defaultPrevented).toBe(true);

    viewport.dispatchEvent(new MouseEvent('dblclick'));

    // Switching away from third-person lets wheel events pass through untouched.
    fixture.componentRef.setInput('cameraMode', 'first-person');
    fixture.detectChanges();
    const wheelIgnored = new WheelEvent('wheel', { deltaY: 120, cancelable: true });
    viewport.dispatchEvent(wheelIgnored);
    expect(wheelIgnored.defaultPrevented).toBe(false);
  });

  it('reserves left-click for tile movement and uses right-drag for 360-degree camera orbiting', () => {
    const viewport = (fixture.nativeElement as HTMLElement).querySelector(
      '.viewport-3d',
    ) as HTMLElement;

    // Left-click drag must NOT start camera orbiting.
    viewport.dispatchEvent(
      new MouseEvent('pointerdown', { clientX: 100, clientY: 100, button: 0, bubbles: true }),
    );
    viewport.dispatchEvent(
      new MouseEvent('pointermove', { clientX: 180, clientY: 110, bubbles: true }),
    );
    fixture.detectChanges();
    expect(viewport.classList.contains('is-orbiting')).toBe(false);

    // Right-click drag starts 360-degree camera orbiting cleanly.
    const down = new MouseEvent('pointerdown', {
      clientX: 100,
      clientY: 100,
      button: 2,
      bubbles: true,
    });
    Object.defineProperty(down, 'pointerType', { value: 'mouse' });
    Object.defineProperty(down, 'pointerId', { value: 7 });
    viewport.dispatchEvent(down);

    const move = new MouseEvent('pointermove', { clientX: 190, clientY: 115, bubbles: true });
    Object.defineProperty(move, 'pointerType', { value: 'mouse' });
    Object.defineProperty(move, 'pointerId', { value: 7 });
    viewport.dispatchEvent(move);
    fixture.detectChanges();
    expect(viewport.classList.contains('is-orbiting')).toBe(true);

    const up = new MouseEvent('pointerup', { clientX: 190, clientY: 115, bubbles: true });
    Object.defineProperty(up, 'pointerId', { value: 7 });
    viewport.dispatchEvent(up);
    fixture.detectChanges();
    expect(viewport.classList.contains('is-orbiting')).toBe(false);

    const ctxMenu = new MouseEvent('contextmenu', { cancelable: true });
    viewport.dispatchEvent(ctxMenu);
    expect(ctxMenu.defaultPrevented).toBe(true);
  });

  it('allows free-look left-click dragging in 1st-person mode', () => {
    fixture.componentRef.setInput('cameraMode', 'first-person');
    fixture.detectChanges();
    const viewport = (fixture.nativeElement as HTMLElement).querySelector(
      '.viewport-3d',
    ) as HTMLElement;

    const down = new MouseEvent('pointerdown', {
      clientX: 120,
      clientY: 120,
      button: 0,
      bubbles: true,
    });
    Object.defineProperty(down, 'pointerType', { value: 'mouse' });
    Object.defineProperty(down, 'pointerId', { value: 9 });
    viewport.dispatchEvent(down);

    const move = new MouseEvent('pointermove', { clientX: 240, clientY: 125, bubbles: true });
    Object.defineProperty(move, 'pointerType', { value: 'mouse' });
    Object.defineProperty(move, 'pointerId', { value: 9 });
    viewport.dispatchEvent(move);
    fixture.detectChanges();
    expect(viewport.classList.contains('is-orbiting')).toBe(true);

    const up = new MouseEvent('pointerup', { clientX: 240, clientY: 125, bubbles: true });
    Object.defineProperty(up, 'pointerId', { value: 9 });
    viewport.dispatchEvent(up);
    fixture.detectChanges();
    expect(viewport.classList.contains('is-orbiting')).toBe(false);
  });
});
