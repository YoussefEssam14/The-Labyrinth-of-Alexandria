import {
  AfterViewInit,
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  NgZone,
  effect,
  inject,
  input,
  output,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import * as THREE from 'three';
import { GLTFLoader, GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { clone as cloneSkinned } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { EnemyDto, GemDto, MazeDto } from '../../../core/api/dtos';
import { MazeTheme } from '../../../core/assets/sprite.types';
import { Direction, Position } from '../../../shared/models';
import { Facing } from '../maze-board/maze-board';
import {
  Camera3dMode,
  ENEMY_HEIGHT,
  FIRST_PERSON_PITCH_LIMIT,
  FogMode,
  GraphicsQuality,
  HERO_HEIGHT,
  HeroSkin,
  ORBIT_PITCH_MAX,
  ORBIT_PITCH_MIN,
  THEME_PALETTES_3D,
  THIRD_PERSON_DEFAULT_ZOOM,
  TILE_SIZE,
  ThemePalette3D,
  WALL_HEIGHT,
  applyCameraOrbitDrag,
  applyThirdPersonWheelZoom,
  clampOrbitPitch,
  directionFromClickedTile,
  enemyVariantOrder,
  facingToYaw,
  fogDensityMultiplier,
  gridToWorld,
  shortestAngleDelta,
  worldToGrid,
  yawToFacing,
} from './maze-3d.utils';
import {
  GuardianVfx,
  ProceduralBipedRig,
  THEME_ENEMY_BLUEPRINTS,
  THEME_HERO_BLUEPRINTS,
  applyThemeEnemyStyling,
  applyThemeHeroStyling,
  buildAlexandriaRaiderVisual,
  buildAlexandriaScholarHeroVisual,
  buildGoldenAutomatonVisual,
  buildGuardianFloorDecal,
  buildThemeGem,
  buildThemeLoophole,
  buildThemeWell,
  buildWwiSoldierVisual,
} from './maze-3d-theme-props';
import { Maze3dPostFx } from './maze-3d-postfx';
import {
  buildThemeEntrance,
  buildThemeExit,
  buildWwiCorridorProp,
  buildWwiWallLantern,
} from './maze-3d-architecture';

interface AnimatedActor {
  group: THREE.Group;
  model: THREE.Object3D;
  mixer: THREE.AnimationMixer;
  clips: Map<string, THREE.AnimationAction>;
  activeClip: string | null;
  oneShotUntil: number;
  targetPos: THREE.Vector3;
  targetYaw: number;
  isMoving: boolean;
  theme?: MazeTheme;
  proceduralRig?: ProceduralBipedRig;
  vfx?: GuardianVfx;
  alertLevel?: number;
}

interface ClickRipple {
  mesh: THREE.Mesh;
  life: number;
  maxLife: number;
}

interface TorchAnchor {
  position: THREE.Vector3;
  flame: THREE.Mesh;
  halo: THREE.Sprite;
  phase: number;
}

interface GemActor {
  group: THREE.Group;
  crystal: THREE.Object3D;
  ring: THREE.Object3D;
  halo: THREE.Sprite;
  theme: MazeTheme;
  phase: number;
}

interface BurstParticle {
  mesh: THREE.Mesh;
  velocity: THREE.Vector3;
  life: number;
  maxLife: number;
}

const MODEL_PATHS = {
  queen: 'assets/models/candidates/queen-rigged.glb',
  spartan: 'assets/models/candidates/spartan-warrior.glb',
  mummy: 'assets/models/candidates/mummy-rigged.glb',
  skeleton: 'assets/models/candidates/skeleton-warrior-rigged.glb',
  torch: 'assets/models/torch-mounted.glb',
  shelf: 'assets/models/shelf-candles.glb',
} as const;

const BIPED_CLIP_PATHS = {
  Idle: 'assets/models/candidates/m_idle_neutral_01.glb',
  Walking_A: 'assets/models/candidates/m_walk_neutral_01.glb',
  Running_A: 'assets/models/candidates/m_run_neutral_01.glb',
} as const;

const HIDDEN_HERO_NODES = new Set(['1H_Crossbow', '2H_Crossbow', 'Throwable', 'Knife_Offhand']);
const POOL_TORCH_LIGHT_COUNT = 4;

/**
 * Pure Three.js 3D viewport for the labyrinth board.
 * Consumes the exact same server state signals as {@link MazeBoard} without
 * owning or duplicating any game rules.
 */
@Component({
  selector: 'app-maze-board-3d',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div
      class="viewport-3d"
      [class.is-orbiting]="isOrbiting()"
      [class.is-hovering-tile]="isHoveringTile()"
      #viewport
      aria-label="3D Maze board"
    >
      <canvas #canvas class="canvas-3d"></canvas>
      @if (webglUnavailable()) {
        <div class="fallback-banner">3D view requires WebGL in this browser.</div>
      }
    </div>
  `,
  styleUrl: './maze-board-3d.css',
})
export class MazeBoard3d implements AfterViewInit {
  private readonly destroyRef = inject(DestroyRef);
  private readonly ngZone = inject(NgZone);

  readonly maze = input.required<MazeDto>();
  readonly theme = input<MazeTheme>('pharaonic');
  readonly hero = input.required<Position>();
  readonly enemies = input<EnemyDto[]>([]);
  readonly gems = input<GemDto[]>([]);
  readonly facing = input<Facing>('down');
  readonly level = input<string>('EASY');
  readonly lost = input<boolean>(false);
  readonly won = input<boolean>(false);
  readonly cameraMode = input<Camera3dMode>('third-person');
  readonly fogMode = input<FogMode>('tomb');
  readonly graphicsQuality = input<GraphicsQuality>('ultra');
  readonly lives = input<number>(3);
  readonly heroSkin = input<HeroSkin>('pharaonic');
  readonly resetCameraPulse = input<number>(0);
  readonly fpTurnStep = input<{ delta: -1 | 1; pulse: number }>({ delta: 1, pulse: 0 });
  readonly hurtPulse = input<number>(0);
  readonly gemPulse = input<number>(0);
  readonly teleportPulse = input<number>(0);

  /** Emits a cardinal movement direction when the player left-clicks a walkable 3D floor tile. */
  readonly tileMove = output<Direction>();
  /** Emits the nearest cardinal facing whenever the free-look 1st-person camera turns across quadrants. */
  readonly lookFacingChange = output<Facing>();

  protected readonly webglUnavailable = signal(false);
  protected readonly isOrbiting = signal(false);
  protected readonly isHoveringTile = signal(false);

  private readonly viewportRef = viewChild.required<ElementRef<HTMLDivElement>>('viewport');
  private readonly canvasRef = viewChild.required<ElementRef<HTMLCanvasElement>>('canvas');

  private readonly loader = (() => {
    const l = new GLTFLoader();
    l.setMeshoptDecoder(MeshoptDecoder);
    return l;
  })();
  private readonly textureLoader = new THREE.TextureLoader();
  private readonly modelCache = new Map<string, Promise<GLTF>>();
  private bipedClipsPromise: Promise<THREE.AnimationClip[]> | null = null;

  private renderer: THREE.WebGLRenderer | null = null;
  private postFx: Maze3dPostFx | null = null;
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(50, 1, 0.1, 140);
  private worldRoot = new THREE.Group();
  private dynamicRoot = new THREE.Group();
  private effectsRoot = new THREE.Group();

  private hemiLight = new THREE.HemisphereLight(0x7c6e85, 0x120a05, 0.16);
  private dirLight = new THREE.DirectionalLight(0x7e92c4, 0.22);
  private heroLight = new THREE.PointLight(0xff8a2b, 10.5, 16.5, 1.55);
  private guardianRimLight = new THREE.PointLight(0xffb866, 0, 7.5, 1.8);
  private wallTorchLights: THREE.PointLight[] = [];
  private pmremTarget: THREE.WebGLRenderTarget | null = null;
  private ceilingMesh: THREE.Mesh | null = null;
  private wallCollider: THREE.InstancedMesh | null = null;
  private hoverReticle: THREE.Group | null = null;
  private ambientParticles: THREE.Points | null = null;
  private ambientParticleIsRain = false;
  private ambientParticleVelocities: Float32Array | null = null;
  private readonly wellWaters: THREE.Mesh[] = [];
  private readonly cameraRaycaster = new THREE.Raycaster();
  private readonly pickRaycaster = new THREE.Raycaster();
  private readonly groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  private readonly pickPoint = new THREE.Vector3();
  private readonly pickNdc = new THREE.Vector2();
  private readonly rayOrigin = new THREE.Vector3();
  private readonly rayDir = new THREE.Vector3();
  private readonly desiredPosScratch = new THREE.Vector3();
  private readonly desiredTargetScratch = new THREE.Vector3();
  private readonly renderLookScratch = new THREE.Vector3();
  private lastTorchSortPos = new THREE.Vector3(Infinity, Infinity, Infinity);
  private nearestTorches: TorchAnchor[] = [];
  private glowSpriteTex: THREE.CanvasTexture | null = null;

  private heroActor: AnimatedActor | null = null;
  private loadedHeroSkin: HeroSkin | null = null;
  private heroLoadToken = 0;
  private readonly enemyActors = new Map<number, AnimatedActor>();
  private readonly enemyTargetKeys = new Map<number, string>();
  private readonly gemActors = new Map<number, GemActor>();
  private readonly torchAnchors: TorchAnchor[] = [];
  private readonly loopholeRings: THREE.Object3D[] = [];
  private readonly bursts: BurstParticle[] = [];
  private readonly clickRipples: ClickRipple[] = [];
  private currentDangerLevel = 0;
  private readonly wallCutawayUniforms = {
    uHeroPos: { value: new THREE.Vector3() },
    uCamPos: { value: new THREE.Vector3() },
    uCutawayActive: { value: 1.0 },
  };

  private resizeObserver: ResizeObserver | null = null;
  private viewportEl: HTMLDivElement | null = null;
  private rafId: number | null = null;
  private lastTimestamp = 0;
  private clockSeconds = 0;
  private initialized = false;
  private destroyed = false;

  private lastWorldKey = '';
  private lastHeroWorldPos = new THREE.Vector3();
  private hasHeroInitialPos = false;
  private cameraPosInitialized = false;
  private cameraTarget = new THREE.Vector3();
  private thirdPersonZoom = THIRD_PERSON_DEFAULT_ZOOM;
  private targetThirdPersonZoom = THIRD_PERSON_DEFAULT_ZOOM;
  private orbitYaw = 0;
  private targetOrbitYaw = 0;
  private orbitPitch = 0;
  private targetOrbitPitch = 0;
  private fpYaw = 0;
  private targetFpYaw = 0;
  private fpPitch = 0;
  private targetFpPitch = 0;
  private lastFpTurnPulse = 0;
  private lastEmittedFpFacing: Facing | null = null;
  private dragPointerId: number | null = null;
  private dragButton: number | null = null;
  private dragLastX = 0;
  private dragLastY = 0;
  private dragMoved = false;
  private lastCameraMode: Camera3dMode | null = null;
  private shakeIntensity = 0;
  private hurtFlashTimer = 0;

  private lastResetCameraPulse = 0;
  private lastHurtPulse = 0;
  private lastGemPulse = 0;
  private lastTeleportPulse = 0;

  private readonly sharedGemGeo = (() => {
    // 8-sided brilliant-cut gemstone profile (pointed pavilion, crisp girdle, sloped crown, flat table).
    const pts = [
      new THREE.Vector2(0.0, -0.34),
      new THREE.Vector2(0.21, 0.04),
      new THREE.Vector2(0.22, 0.09),
      new THREE.Vector2(0.14, 0.24),
      new THREE.Vector2(0.0, 0.24),
    ];
    const geo = new THREE.LatheGeometry(pts, 8);
    geo.computeVertexNormals();
    return geo;
  })();
  private readonly sharedGemRingGeo = new THREE.TorusGeometry(0.245, 0.022, 8, 24);
  private readonly sharedBurstGeo = new THREE.SphereGeometry(0.06, 6, 6);
  private readonly sharedRippleGeo = new THREE.RingGeometry(0.42, 0.56, 28);

  constructor() {
    // Rebuild maze architecture when maze or theme changes.
    effect(() => {
      const m = this.maze();
      const t = this.theme();
      if (!this.initialized) return;
      const key = `${t}:${m.width}x${m.height}:${m.cells.map((r) => r.join(',')).join(';')}`;
      if (key === this.lastWorldKey) return;
      this.lastWorldKey = key;
      untracked(() => void this.rebuildMazeWorld(m, t));
    });

    // Swap hero 3D character whenever the selected hero skin changes.
    effect(() => {
      const skin = this.heroSkin();
      if (!this.initialized || skin === this.loadedHeroSkin) return;
      untracked(() => void this.initHeroActor(skin));
    });

    // Reset camera rotation & zoom when requested externally (e.g. R shortcut or reset button).
    effect(() => {
      const pulse = this.resetCameraPulse();
      if (!this.initialized || pulse <= this.lastResetCameraPulse) return;
      this.lastResetCameraPulse = pulse;
      untracked(() => this.resetCameraView());
    });

    // Update hero target position & facing.
    effect(() => {
      const pos = this.hero();
      const facing = this.facing();
      if (!this.initialized || !this.heroActor) return;
      untracked(() => this.updateHeroTargets(pos, facing));
    });

    // Sync enemy actors cleanly by id and active theme.
    effect(() => {
      const list = this.enemies();
      const lvl = this.level();
      const t = this.theme();
      if (!this.initialized) return;
      untracked(() => void this.syncEnemies(list, lvl, t));
    });

    // Sync gem actors cleanly by id.
    effect(() => {
      const list = this.gems();
      const t = this.theme();
      if (!this.initialized) return;
      untracked(() => this.syncGems(list, t));
    });

    // React to end states & event pulses.
    effect(() => {
      const hurt = this.hurtPulse();
      const gem = this.gemPulse();
      const tp = this.teleportPulse();
      const isLost = this.lost();
      const isWon = this.won();
      if (!this.initialized) return;
      untracked(() => {
        if (hurt > this.lastHurtPulse) {
          this.lastHurtPulse = hurt;
          this.triggerHurtEffect();
        }
        if (gem > this.lastGemPulse) {
          this.lastGemPulse = gem;
          this.triggerGemEffect();
        }
        if (tp > this.lastTeleportPulse) {
          this.lastTeleportPulse = tp;
          this.triggerTeleportEffect();
        }
        if (isLost && this.heroActor) {
          this.playOneShotClip(this.heroActor, 'Death_A', true);
        } else if (isWon && this.heroActor) {
          this.switchClip(this.heroActor, 'Cheer', 0.2);
        }
      });
    });

    // Sync AAA post-processing theme color grade & graphics quality tier.
    effect(() => {
      const t = this.theme();
      const q = this.graphicsQuality();
      if (!this.initialized) return;
      untracked(() => this.applyGraphicsQuality(q, t));
    });

    // Apply Q/E 90-degree free-look turns when in 1st-person mode.
    effect(() => {
      const step = this.fpTurnStep();
      if (!this.initialized || step.pulse <= this.lastFpTurnPulse) return;
      this.lastFpTurnPulse = step.pulse;
      untracked(() => {
        if (this.cameraMode() !== 'first-person') return;
        this.targetFpYaw += step.delta === -1 ? Math.PI / 2 : -Math.PI / 2;
        this.emitFpFacingIfChanged(this.targetFpYaw);
      });
    });

    this.destroyRef.onDestroy(() => this.teardown());
  }

  private emitFpFacingIfChanged(yaw: number): void {
    const facing = yawToFacing(yaw);
    if (facing !== this.lastEmittedFpFacing) {
      this.lastEmittedFpFacing = facing;
      this.lookFacingChange.emit(facing);
    }
  }

  private resetCameraView(): void {
    if (this.cameraMode() === 'first-person') {
      this.targetFpPitch = 0;
      this.targetFpYaw = Math.round(this.targetFpYaw / (Math.PI / 2)) * (Math.PI / 2);
      this.emitFpFacingIfChanged(this.targetFpYaw);
      return;
    }
    this.targetOrbitYaw = 0;
    this.targetOrbitPitch = 0;
    this.targetThirdPersonZoom = THIRD_PERSON_DEFAULT_ZOOM;
  }

  private pickGridFromClientPoint(clientX: number, clientY: number): Position | null {
    const viewport = this.viewportEl;
    if (!viewport || !this.renderer) return null;
    const rect = viewport.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;

    this.pickNdc.set(
      ((clientX - rect.left) / rect.width) * 2 - 1,
      -((clientY - rect.top) / rect.height) * 2 + 1,
    );
    this.pickRaycaster.setFromCamera(this.pickNdc, this.camera);
    if (!this.pickRaycaster.ray.intersectPlane(this.groundPlane, this.pickPoint)) {
      return null;
    }
    return worldToGrid(this.pickPoint.x, this.pickPoint.z);
  }

  private readonly onWheel = (event: WheelEvent): void => {
    if (this.cameraMode() !== 'third-person') return;
    event.preventDefault();
    this.targetThirdPersonZoom = applyThirdPersonWheelZoom(
      this.targetThirdPersonZoom,
      event.deltaY,
      event.deltaMode,
    );
  };

  private readonly onPointerDown = (event: PointerEvent): void => {
    const isTouch = event.pointerType === 'touch';
    const isFp = this.cameraMode() === 'first-person';

    // In 3rd-person / close-up, left-click is strictly for moving on tiles (never drags camera).
    // In 1st-person, both left-drag and right-drag freely rotate the 360-degree camera.
    if (!isFp && !isTouch && event.button === 0) {
      const clickedGrid = this.pickGridFromClientPoint(event.clientX, event.clientY);
      if (clickedGrid) {
        const dir = directionFromClickedTile(this.hero(), clickedGrid, this.maze());
        if (dir) {
          this.spawnClickRipple(clickedGrid);
          this.tileMove.emit(dir);
        }
      }
      return;
    }

    if (!isTouch && !isFp && event.button !== 2 && event.button !== 1) return;
    if (!isTouch && isFp && event.button !== 0 && event.button !== 2 && event.button !== 1) return;
    this.dragPointerId = event.pointerId;
    this.dragButton = event.button;
    this.dragLastX = event.clientX;
    this.dragLastY = event.clientY;
    this.dragMoved = false;
    this.viewportEl?.setPointerCapture?.(event.pointerId);
  };

  private readonly onPointerMove = (event: PointerEvent): void => {
    if (this.dragPointerId !== null && event.pointerId === this.dragPointerId) {
      const dx = event.clientX - this.dragLastX;
      const dy = event.clientY - this.dragLastY;
      this.dragLastX = event.clientX;
      this.dragLastY = event.clientY;

      if (!this.dragMoved && Math.hypot(dx, dy) > 2) {
        this.dragMoved = true;
        this.isOrbiting.set(true);
      }

      if (this.cameraMode() === 'first-person') {
        const next = applyCameraOrbitDrag(
          this.targetFpYaw,
          this.targetFpPitch,
          dx,
          dy,
          -FIRST_PERSON_PITCH_LIMIT,
          FIRST_PERSON_PITCH_LIMIT,
        );
        this.targetFpYaw = next.yaw;
        this.targetFpPitch = next.pitch;
        this.emitFpFacingIfChanged(this.targetFpYaw);
      } else {
        const next = applyCameraOrbitDrag(
          this.targetOrbitYaw,
          this.targetOrbitPitch,
          dx,
          dy,
          ORBIT_PITCH_MIN,
          ORBIT_PITCH_MAX,
        );
        this.targetOrbitYaw = next.yaw;
        this.targetOrbitPitch = next.pitch;
      }
      return;
    }

    // Update subtle floor hover reticle for left-click tile movement.
    if (event.pointerType !== 'touch' && this.cameraMode() !== 'first-person') {
      const hovered = this.pickGridFromClientPoint(event.clientX, event.clientY);
      const validDir = hovered ? directionFromClickedTile(this.hero(), hovered, this.maze()) : null;
      if (hovered && validDir && this.hoverReticle) {
        const w = gridToWorld(hovered);
        this.hoverReticle.position.set(w.x, 0.032, w.z);
        this.hoverReticle.visible = true;
        this.isHoveringTile.set(true);
      } else {
        if (this.hoverReticle) this.hoverReticle.visible = false;
        this.isHoveringTile.set(false);
      }
    }
  };

  private readonly onPointerUp = (event: PointerEvent): void => {
    if (this.dragPointerId === null || event.pointerId !== this.dragPointerId) return;
    // Quick middle-click tap (without dragging) resets camera orbit & zoom cleanly.
    if (this.dragButton === 1 && !this.dragMoved) {
      this.resetCameraView();
    }
    this.viewportEl?.releasePointerCapture?.(event.pointerId);
    this.dragPointerId = null;
    this.dragButton = null;
    this.isOrbiting.set(false);
  };

  private readonly onPointerLeave = (): void => {
    if (this.hoverReticle) this.hoverReticle.visible = false;
    this.isHoveringTile.set(false);
  };

  private readonly onContextMenu = (event: MouseEvent): void => {
    event.preventDefault();
  };

  ngAfterViewInit(): void {
    const viewport = this.viewportRef().nativeElement;
    this.viewportEl = viewport;
    viewport.addEventListener('wheel', this.onWheel, { passive: false });
    viewport.addEventListener('pointerdown', this.onPointerDown);
    viewport.addEventListener('pointermove', this.onPointerMove);
    viewport.addEventListener('pointerup', this.onPointerUp);
    viewport.addEventListener('pointercancel', this.onPointerUp);
    viewport.addEventListener('pointerleave', this.onPointerLeave);
    viewport.addEventListener('contextmenu', this.onContextMenu);
    this.initScene();
  }

  private initScene(): void {
    const canvas = this.canvasRef().nativeElement;
    const viewport = this.viewportRef().nativeElement;

    try {
      this.renderer = new THREE.WebGLRenderer({
        canvas,
        antialias: true,
        powerPreference: 'high-performance',
      });
    } catch {
      this.webglUnavailable.set(true);
      return;
    }

    const r = this.renderer;
    r.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    r.shadowMap.enabled = true;
    r.shadowMap.type = THREE.PCFShadowMap;
    r.toneMapping = THREE.ACESFilmicToneMapping;
    r.toneMappingExposure = 0.96;
    r.outputColorSpace = THREE.SRGBColorSpace;

    // Rich dark-crypt PMREM environment reflections so metallic armor, bronze weapons, and jewels gleam.
    try {
      const pmrem = new THREE.PMREMGenerator(r);
      this.pmremTarget = pmrem.fromScene(new RoomEnvironment(), 0.05);
      this.scene.environment = this.pmremTarget.texture;
      this.scene.environmentIntensity = 0.16;
      pmrem.dispose();
    } catch {
      // Optional visual enhancement; safe to skip if unsupported.
    }

    this.scene.add(this.worldRoot);
    this.scene.add(this.dynamicRoot);
    this.scene.add(this.effectsRoot);

    // Subtle floor tile hover reticle for left-click movement feedback.
    this.hoverReticle = this.createHoverReticle();
    this.hoverReticle.visible = false;
    this.effectsRoot.add(this.hoverReticle);

    this.dirLight.position.set(14, 24, 12);
    this.dirLight.castShadow = false;
    this.scene.add(this.hemiLight, this.dirLight);

    // High-resolution soft shadows on the hero's torchlight and closest corridor torch.
    this.heroLight.castShadow = true;
    this.heroLight.shadow.mapSize.set(1024, 1024);
    this.heroLight.shadow.camera.near = 0.25;
    this.heroLight.shadow.camera.far = 18;
    this.heroLight.shadow.bias = -0.0004;
    this.heroLight.shadow.normalBias = 0.026;
    this.heroLight.shadow.radius = 2.0;
    this.scene.add(this.heroLight);
    this.scene.add(this.guardianRimLight);

    // Closest wall torch casts real shadows in Ultra so firelight never bleeds through solid walls.
    for (let i = 0; i < POOL_TORCH_LIGHT_COUNT; i++) {
      const light = new THREE.PointLight(0xff8a2b, 2.8, 10.5, 1.65);
      if (i === 0) {
        light.castShadow = true;
        light.shadow.mapSize.set(512, 512);
        light.shadow.camera.near = 0.25;
        light.shadow.camera.far = 12;
        light.shadow.bias = -0.0005;
        light.shadow.normalBias = 0.026;
        light.shadow.radius = 1.8;
      } else {
        light.castShadow = false;
      }
      this.scene.add(light);
      this.wallTorchLights.push(light);
    }

    this.updateRendererSize(viewport.clientWidth, viewport.clientHeight);
    this.postFx = new Maze3dPostFx(
      r,
      this.scene,
      this.camera,
      viewport.clientWidth,
      viewport.clientHeight,
    );
    this.applyGraphicsQuality(this.graphicsQuality(), this.theme());
    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver((entries) => {
        for (const entry of entries) {
          this.updateRendererSize(entry.contentRect.width, entry.contentRect.height);
        }
      });
      this.resizeObserver.observe(viewport);
    }

    this.initialized = true;

    const m = this.maze();
    const t = this.theme();
    this.lastWorldKey = `${t}:${m.width}x${m.height}:${m.cells.map((r) => r.join(',')).join(';')}`;
    void this.rebuildMazeWorld(m, t);
    void this.initHeroActor(this.heroSkin());
    void this.syncEnemies(this.enemies(), this.level(), t);
    this.syncGems(this.gems(), t);

    this.lastTimestamp = performance.now();
    this.ngZone.runOutsideAngular(() => {
      this.animate(this.lastTimestamp);
    });
  }

  private createHoverReticle(): THREE.Group {
    const group = new THREE.Group();
    const mat = new THREE.MeshBasicMaterial({
      color: 0xf6cf74,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
    });
    const edgeLen = 0.42;
    const thick = 0.06;
    const half = TILE_SIZE * 0.44;
    const corners: [number, number][] = [
      [-1, -1],
      [1, -1],
      [-1, 1],
      [1, 1],
    ];
    for (const [sx, sz] of corners) {
      const hBar = new THREE.Mesh(new THREE.PlaneGeometry(edgeLen, thick), mat);
      hBar.rotation.x = -Math.PI / 2;
      hBar.position.set(sx * (half - edgeLen / 2), 0, sz * half);
      hBar.userData['owned'] = true;
      const vBar = new THREE.Mesh(new THREE.PlaneGeometry(thick, edgeLen), mat);
      vBar.rotation.x = -Math.PI / 2;
      vBar.position.set(sx * half, 0, sz * (half - edgeLen / 2));
      vBar.userData['owned'] = true;
      group.add(hBar, vBar);
    }
    return group;
  }

  private applyGraphicsQuality(quality: GraphicsQuality, theme: MazeTheme): void {
    this.postFx?.setTheme(theme);
    this.postFx?.setQuality(quality);
    if (this.renderer) {
      const targetRatio =
        quality === 'ultra'
          ? Math.min(window.devicePixelRatio || 1, 1.5)
          : quality === 'medium'
            ? 1
            : 0.85;
      this.renderer.setPixelRatio(targetRatio);
      this.postFx?.setPixelRatio(targetRatio);
      this.renderer.shadowMap.enabled = quality !== 'low';
      this.renderer.shadowMap.needsUpdate = true;
    }
    this.heroLight.castShadow = quality !== 'low';
    for (let i = 0; i < this.wallTorchLights.length; i++) {
      this.wallTorchLights[i].castShadow = quality === 'ultra' && i === 0;
      if (quality === 'low' && i >= 2) {
        this.wallTorchLights[i].intensity = 0;
      }
    }
    if (this.ambientParticles) {
      this.ambientParticles.visible = quality !== 'low';
    }
    if (this.pmremTarget) {
      this.scene.environment = quality === 'low' ? null : this.pmremTarget.texture;
    }
  }

  private updateRendererSize(width: number, height: number): void {
    if (!this.renderer) return;
    const w = Math.max(1, Math.floor(width));
    const h = Math.max(1, Math.floor(height));
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);
    this.postFx?.resize(w, h);
  }

  // ---- Asset Loading & Normalization ------------------------------------
  private loadGltf(path: string): Promise<GLTF> {
    let cached = this.modelCache.get(path);
    if (!cached) {
      cached = this.loader.loadAsync(path);
      this.modelCache.set(path, cached);
    }
    return cached;
  }

  /**
   * Scales an imported glTF root so its height equals {@code targetHeight} and
   * anchors its horizontal center at (0, z=0) with its bottom strictly at y = 0.
   */
  private normalizeModel(root: THREE.Object3D, targetHeight: number): THREE.Group {
    const wrapper = new THREE.Group();
    wrapper.add(root);
    root.updateMatrixWorld(true);

    const box = new THREE.Box3().setFromObject(root);
    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    box.getSize(size);
    box.getCenter(center);

    const scale = size.y > 1e-4 ? targetHeight / size.y : 1;
    root.scale.setScalar(scale);
    root.position.set(-center.x * scale, -box.min.y * scale, -center.z * scale);

    root.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.castShadow = true;
        obj.receiveShadow = true;
      }
    });
    return wrapper;
  }

  private loadBipedClips(): Promise<THREE.AnimationClip[]> {
    if (!this.bipedClipsPromise) {
      this.bipedClipsPromise = Promise.all(
        Object.entries(BIPED_CLIP_PATHS).map(async ([clipName, path]) => {
          const gltf = await this.loadGltf(path);
          const src = gltf.animations[0];
          if (!src) return null;
          const cloned = src.clone();
          cloned.name = clipName;
          return cloned;
        }),
      ).then((clips) => clips.filter((c): c is THREE.AnimationClip => c !== null));
    }
    return this.bipedClipsPromise;
  }

  private buildAnimatedActor(
    sourceGltf: GLTF,
    targetHeight: number,
    position: Position,
    facing: Facing,
    hideNodes?: Set<string>,
  ): AnimatedActor {
    const clonedRoot = cloneSkinned(sourceGltf.scene);
    if (hideNodes) {
      clonedRoot.traverse((obj) => {
        if (hideNodes.has(obj.name)) {
          obj.visible = false;
        }
      });
    }

    const model = this.normalizeModel(clonedRoot, targetHeight);
    const mixer = new THREE.AnimationMixer(clonedRoot);
    const clips = new Map<string, THREE.AnimationAction>();
    for (const clip of sourceGltf.animations) {
      clips.set(clip.name, mixer.clipAction(clip));
    }

    const group = new THREE.Group();
    group.add(model);

    const world = gridToWorld(position);
    group.position.set(world.x, 0, world.z);
    const yaw = facingToYaw(facing);
    group.rotation.y = yaw;

    const actor: AnimatedActor = {
      group,
      model,
      mixer,
      clips,
      activeClip: null,
      oneShotUntil: 0,
      targetPos: new THREE.Vector3(world.x, 0, world.z),
      targetYaw: yaw,
      isMoving: false,
    };

    if (clips.size === 0) {
      void this.loadBipedClips().then((sharedClips) => {
        if (this.destroyed) return;
        for (const clip of sharedClips) {
          actor.clips.set(clip.name, actor.mixer.clipAction(clip));
        }
        if (actor.clips.has('Idle')) {
          this.switchClip(actor, 'Idle', 0);
        }
      });
    } else {
      const initialClip = clips.has('Idle') ? 'Idle' : (sourceGltf.animations[0]?.name ?? '');
      this.switchClip(actor, initialClip, 0);
    }
    return actor;
  }

  private async initHeroActor(skin: HeroSkin): Promise<void> {
    const token = ++this.heroLoadToken;
    const blueprint = THEME_HERO_BLUEPRINTS[skin];

    try {
      const pos = this.hero();
      const facing = this.facing();
      let actor: AnimatedActor;

      if (
        blueprint.modelKey === 'procedural-scholar' ||
        blueprint.modelKey === 'procedural-wwi-hero'
      ) {
        const built =
          blueprint.modelKey === 'procedural-scholar'
            ? buildAlexandriaScholarHeroVisual()
            : buildWwiSoldierVisual('wwi-scout');
        const group = new THREE.Group();
        group.add(built.root);
        const world = gridToWorld(pos);
        group.position.set(world.x, 0, world.z);
        const yaw = facingToYaw(facing);
        group.rotation.y = yaw;
        actor = {
          group,
          model: built.root,
          mixer: new THREE.AnimationMixer(built.root),
          clips: new Map(),
          activeClip: null,
          oneShotUntil: 0,
          targetPos: new THREE.Vector3(world.x, 0, world.z),
          targetYaw: yaw,
          isMoving: false,
          proceduralRig: built.rig,
        };
      } else {
        const gltf = await this.loadGltf(MODEL_PATHS[blueprint.modelKey]);
        if (this.destroyed || token !== this.heroLoadToken) return;
        actor = this.buildAnimatedActor(gltf, HERO_HEIGHT, pos, facing, HIDDEN_HERO_NODES);
        actor.mixer.update(0);
        applyThemeHeroStyling(actor.group, actor.model, blueprint);
      }

      if (this.destroyed || token !== this.heroLoadToken) return;

      // Preserve smooth world position if swapping hero skins mid-game.
      if (this.heroActor) {
        actor.group.position.copy(this.heroActor.group.position);
        actor.targetPos.copy(this.heroActor.targetPos);
        actor.group.rotation.y = this.heroActor.group.rotation.y;
        actor.targetYaw = this.heroActor.targetYaw;
        this.disposeGroup(this.heroActor.group);
        this.dynamicRoot.remove(this.heroActor.group);
      }

      // Soft feathered warm light pool framing the hero on the floor without a harsh UI ring.
      const basePool = new THREE.Mesh(
        new THREE.PlaneGeometry(1.35, 1.35),
        new THREE.MeshBasicMaterial({
          map: this.getGlowSpriteTexture(),
          color: THEME_PALETTES_3D[this.theme()].torchLight,
          transparent: true,
          opacity: 0.34,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        }),
      );
      basePool.rotation.x = -Math.PI / 2;
      basePool.position.y = 0.015;
      basePool.userData['owned'] = true;
      actor.group.add(basePool);

      this.heroActor = actor;
      this.loadedHeroSkin = skin;
      this.dynamicRoot.add(actor.group);
      const w = gridToWorld(pos);
      this.lastHeroWorldPos.set(w.x, 0, w.z);
      this.hasHeroInitialPos = true;
    } catch (err) {
      console.error('[MazeBoard3d] Failed to load hero model:', err);
    }
  }

  private updateHeroTargets(pos: Position, facing: Facing): void {
    const actor = this.heroActor;
    if (!actor) return;

    const w = gridToWorld(pos);
    if (
      this.hoverReticle?.visible &&
      Math.abs(this.hoverReticle.position.x - w.x) < 0.1 &&
      Math.abs(this.hoverReticle.position.z - w.z) < 0.1
    ) {
      this.hoverReticle.visible = false;
      this.isHoveringTile.set(false);
    }
    const nextVec = new THREE.Vector3(w.x, 0, w.z);
    const jumpDist = this.hasHeroInitialPos ? this.lastHeroWorldPos.distanceTo(nextVec) : 0;
    this.lastHeroWorldPos.copy(nextVec);
    this.hasHeroInitialPos = true;

    actor.targetYaw = facingToYaw(facing);
    if (this.cameraMode() === 'first-person') {
      let delta = actor.targetYaw - this.targetFpYaw;
      while (delta > Math.PI) delta -= Math.PI * 2;
      while (delta < -Math.PI) delta += Math.PI * 2;
      this.targetFpYaw += delta;
      this.lastEmittedFpFacing = facing;
    }
    if (jumpDist > TILE_SIZE * 1.55) {
      // Loophole teleport: snap cleanly instead of sliding through walls.
      actor.group.position.copy(nextVec);
      actor.targetPos.copy(nextVec);
      actor.group.rotation.y = actor.targetYaw;
      if (this.cameraMode() === 'first-person') {
        this.fpYaw = this.targetFpYaw;
      }
      this.cameraPosInitialized = false;
    } else {
      if (jumpDist > 0.1) {
        this.spawnStepPuff(actor.group.position, this.theme());
      }
      actor.targetPos.copy(nextVec);
    }
  }

  // ---- World Geometry ---------------------------------------------------
  private async rebuildMazeWorld(maze: MazeDto, theme: MazeTheme): Promise<void> {
    this.disposeGroup(this.worldRoot);
    this.torchAnchors.length = 0;
    this.loopholeRings.length = 0;
    this.wellWaters.length = 0;
    this.nearestTorches = [];
    this.lastTorchSortPos.set(Infinity, Infinity, Infinity);
    this.wallCollider = null;
    this.ceilingMesh = null;
    this.ambientParticles = null;
    this.ambientParticleVelocities = null;

    const palette = THEME_PALETTES_3D[theme];
    this.applyPalette(palette);

    const worldWidth = maze.width * TILE_SIZE;
    const worldDepth = maze.height * TILE_SIZE;
    const centerX = ((maze.width - 1) * TILE_SIZE) / 2;
    const centerZ = ((maze.height - 1) * TILE_SIZE) / 2;

    // 1. Painted theme floor texture + derived PBR bump & wet/polished roughness maps.
    const rawFloorTex = await this.loadOptionalTexture(`assets/themes/${theme}/board/floor.png`);
    if (this.destroyed) return;
    let floorTex: THREE.Texture;
    let floorBump: THREE.CanvasTexture | null = null;
    let floorRoughness: THREE.CanvasTexture | null = null;
    if (rawFloorTex) {
      rawFloorTex.wrapS = THREE.RepeatWrapping;
      rawFloorTex.wrapT = THREE.RepeatWrapping;
      rawFloorTex.repeat.set(maze.width / 2.2, maze.height / 2.2);
      rawFloorTex.anisotropy = 8;
      floorTex = rawFloorTex;
      floorBump = this.createBumpMapFromTexture(rawFloorTex, maze.width / 2.2, maze.height / 2.2);
      floorRoughness = this.createRoughnessMapFromTexture(
        rawFloorTex,
        theme,
        maze.width / 2.2,
        maze.height / 2.2,
      );
    } else {
      floorTex = this.createFlagstoneTexture(palette, maze.width, maze.height);
    }

    const floorGeo = new THREE.PlaneGeometry(worldWidth, worldDepth);
    const floorMat = new THREE.MeshStandardMaterial({
      map: floorTex,
      ...(floorBump ? { bumpMap: floorBump, bumpScale: theme === 'wwi' ? 0.09 : 0.06 } : {}),
      ...(floorRoughness
        ? { roughnessMap: floorRoughness, roughness: 1.0 }
        : { roughness: theme === 'wwi' ? 0.62 : 0.84 }),
      metalness: theme === 'wwi' ? 0.14 : theme === 'greek' || theme === 'alexandria' ? 0.09 : 0.05,
      envMapIntensity:
        theme === 'wwi' ? 1.65 : theme === 'greek' || theme === 'alexandria' ? 1.35 : 1.0,
    });
    const floorMesh = new THREE.Mesh(floorGeo, floorMat);
    floorMesh.rotation.x = -Math.PI / 2;
    floorMesh.position.set(centerX, 0, centerZ);
    floorMesh.receiveShadow = true;
    floorMesh.userData['owned'] = true;
    this.worldRoot.add(floorMesh);

    // 1b. Underground stone ceiling (visible in 1st-person mode so corridors feel truly enclosed).
    const ceilTex = this.createFlagstoneTexture(
      { ...palette, floorBase: '#1e1812', floorStone: '#261e16', floorGrout: '#0c0907' },
      maze.width,
      maze.height,
    );
    const ceilGeo = new THREE.PlaneGeometry(worldWidth, worldDepth);
    const ceilMat = new THREE.MeshStandardMaterial({
      map: ceilTex,
      roughness: 0.94,
      metalness: 0.02,
    });
    const ceiling = new THREE.Mesh(ceilGeo, ceilMat);
    ceiling.rotation.x = Math.PI / 2;
    ceiling.position.set(centerX, WALL_HEIGHT + 0.04, centerZ);
    ceiling.receiveShadow = true;
    ceiling.visible = this.cameraMode() === 'first-person';
    ceiling.userData['owned'] = true;
    this.ceilingMesh = ceiling;
    this.worldRoot.add(ceiling);

    // 2. Count wall tiles & collect special cells.
    const wallCoords: Position[] = [];
    const wellCoords: Position[] = [];
    const loopholeCoords: Position[] = [];
    const entranceCoords: Position[] = [];
    const exitCoords: Position[] = [];

    for (let y = 0; y < maze.height; y++) {
      for (let x = 0; x < maze.width; x++) {
        switch (maze.cells[y][x]) {
          case 'WALL':
            wallCoords.push({ x, y });
            break;
          case 'WELL':
            wellCoords.push({ x, y });
            break;
          case 'LOOPHOLE':
            loopholeCoords.push({ x, y });
            break;
          case 'ENTRANCE':
            entranceCoords.push({ x, y });
            break;
          case 'EXIT':
            exitCoords.push({ x, y });
            break;
        }
      }
    }

    // 3. Instanced walls with theme texture, bump relief, subtle tone variation & flush stone cap.
    let sharedWallTex: THREE.Texture | null = null;
    let sharedWallBump: THREE.CanvasTexture | null = null;
    if (wallCoords.length > 0) {
      const rawWallTex = await this.loadTexture(`assets/themes/${theme}/board/wall.png`);
      if (this.destroyed) return;
      const wallTex = this.cropSeamlessWallTexture(rawWallTex, palette, theme);
      const wallBump = this.createBumpMapFromTexture(wallTex, 1, 1);
      sharedWallTex = wallTex;
      sharedWallBump = wallBump;

      const sideMat = new THREE.MeshStandardMaterial({
        map: wallTex,
        ...(wallBump ? { bumpMap: wallBump, bumpScale: 0.11 } : {}),
        roughness: theme === 'wwi' ? 0.8 : 0.88,
        metalness: 0.04,
      });
      const wallCapTex = this.createWallCapTexture(palette);
      const topMat = new THREE.MeshStandardMaterial({
        map: wallCapTex,
        roughness: 0.98,
        metalness: 0.0,
      });
      const wallGeo = new THREE.BoxGeometry(TILE_SIZE, WALL_HEIGHT, TILE_SIZE);
      const walls = new THREE.InstancedMesh(
        wallGeo,
        [sideMat, sideMat, topMat, topMat, sideMat, sideMat],
        wallCoords.length,
      );
      walls.castShadow = true;
      walls.receiveShadow = true;

      const capGeo = new THREE.BoxGeometry(TILE_SIZE, 0.08, TILE_SIZE);
      const capMat = new THREE.MeshStandardMaterial({
        map: wallCapTex,
        roughness: 0.98,
        metalness: 0.0,
      });
      // Ordered Bayer 4x4 screen-door cutaway so orbiting 360 deg behind a wall never hides the hero.
      this.applyWallCutawayShader(sideMat);
      this.applyWallCutawayShader(topMat);
      this.applyWallCutawayShader(capMat);
      const caps = new THREE.InstancedMesh(capGeo, capMat, wallCoords.length);
      caps.receiveShadow = true;

      const dummy = new THREE.Object3D();
      const tint = new THREE.Color();
      wallCoords.forEach((p, i) => {
        const w = gridToWorld(p);
        dummy.position.set(w.x, WALL_HEIGHT / 2, w.z);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        walls.setMatrixAt(i, dummy.matrix);

        // Subtle deterministic stone shade variation breaks up repeated wall blocks.
        const v = 0.88 + (((p.x * 37 + p.y * 17) & 7) / 7) * 0.16;
        tint.setRGB(v, v * 0.99, v * 0.97);
        walls.setColorAt(i, tint);

        dummy.position.set(w.x, WALL_HEIGHT + 0.04, w.z);
        dummy.updateMatrix();
        caps.setMatrixAt(i, dummy.matrix);
      });
      walls.instanceMatrix.needsUpdate = true;
      if (walls.instanceColor) walls.instanceColor.needsUpdate = true;
      caps.instanceMatrix.needsUpdate = true;
      walls.userData['owned'] = true;
      caps.userData['owned'] = true;
      this.wallCollider = walls;
      this.worldRoot.add(walls, caps);
    }

    // 4. Build special tiles (centered per grid cell, matched to the active theme).
    for (const well of wellCoords) {
      const built = buildThemeWell(theme, well, palette, sharedWallBump);
      this.wellWaters.push(built.waterMesh);
      this.worldRoot.add(built.group);
    }
    for (const lp of loopholeCoords) {
      const built = buildThemeLoophole(theme, lp, palette, this.getGlowSpriteTexture());
      this.loopholeRings.push(...built.animatedRings);
      this.worldRoot.add(built.group);
    }
    for (const ent of entranceCoords) {
      this.worldRoot.add(
        buildThemeEntrance(
          theme,
          ent,
          palette,
          sharedWallTex,
          sharedWallBump,
          this.getGlowSpriteTexture(),
        ),
      );
    }
    for (const ex of exitCoords) {
      this.worldRoot.add(buildThemeExit(theme, ex, maze, palette, this.getGlowSpriteTexture()));
    }

    // 4b. Ambient dust motes (or fine rain drizzle in WWI trenches).
    this.buildAmbientParticles(palette);

    // 5. Theme-matched corridor lighting & props (ancient torches/shelves vs WWI hurricane lamps & crates).
    await this.placeCorridorProps(maze, palette, theme);
  }

  private applyPalette(palette: ThemePalette3D): void {
    this.scene.background = new THREE.Color(palette.background);
    this.scene.fog = new THREE.FogExp2(palette.fog, palette.fogDensity);
    this.hemiLight.color.setHex(palette.hemiSky);
    this.hemiLight.groundColor.setHex(palette.hemiGround);
    this.hemiLight.intensity = palette.hemiIntensity;
    this.dirLight.color.setHex(palette.dirColor);
    this.heroLight.color.setHex(palette.torchLight);
    for (const light of this.wallTorchLights) {
      light.color.setHex(palette.torchLight);
    }
  }

  private createFlagstoneTexture(
    palette: ThemePalette3D,
    tilesX: number,
    tilesY: number,
  ): THREE.CanvasTexture {
    const size = 256;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');

    if (ctx) {
      ctx.fillStyle = palette.floorGrout;
      ctx.fillRect(0, 0, size, size);

      const half = size / 2;
      const pad = 7;
      for (let qy = 0; qy < 2; qy++) {
        for (let qx = 0; qx < 2; qx++) {
          const x = qx * half + pad;
          const y = qy * half + pad;
          const w = half - pad * 2;
          const h = half - pad * 2;

          ctx.fillStyle = (qx + qy) % 2 === 0 ? palette.floorBase : palette.floorStone;
          ctx.fillRect(x, y, w, h);

          // Crisp symmetrical stone slab bevel lines.
          ctx.fillStyle = 'rgba(255, 240, 200, 0.09)';
          ctx.fillRect(x, y, w, 4);
          ctx.fillRect(x, y, 4, h);
          ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
          ctx.fillRect(x, y + h - 4, w, 4);
          ctx.fillRect(x + w - 4, y, 4, h);
        }
      }
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(tilesX, tilesY);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return tex;
  }

  private loadOptionalTexture(url: string): Promise<THREE.Texture | null> {
    return new Promise((resolve) => {
      this.textureLoader.load(
        url,
        (tex) => {
          tex.colorSpace = THREE.SRGBColorSpace;
          tex.anisotropy = 4;
          resolve(tex);
        },
        undefined,
        () => resolve(null),
      );
    });
  }

  /** Derives a crisp grayscale height/bump map from a painted texture's luminance. */
  private createBumpMapFromTexture(
    source: THREE.Texture,
    repeatX: number,
    repeatY: number,
  ): THREE.CanvasTexture | null {
    const img = source.image as HTMLImageElement | HTMLCanvasElement | undefined;
    if (!img || !img.width || !img.height) return null;

    const size = 256;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    ctx.drawImage(img, 0, 0, size, size);
    const data = ctx.getImageData(0, 0, size, size);
    const px = data.data;
    for (let i = 0; i < px.length; i += 4) {
      const lum = Math.min(
        255,
        Math.max(
          0,
          Math.round((0.299 * px[i] + 0.587 * px[i + 1] + 0.114 * px[i + 2] - 128) * 1.45 + 128),
        ),
      );
      px[i] = lum;
      px[i + 1] = lum;
      px[i + 2] = lum;
      px[i + 3] = 255;
    }
    ctx.putImageData(data, 0, 0);

    const bump = new THREE.CanvasTexture(canvas);
    bump.wrapS = THREE.RepeatWrapping;
    bump.wrapT = THREE.RepeatWrapping;
    bump.repeat.set(repeatX, repeatY);
    return bump;
  }

  /**
   * Derives a PBR roughness map from the floor texture so wet WWI mud/puddles gleam
   * under lanterns and Greek/Alexandria marble tiles reflect subtle polish while grout stays matte.
   */
  private createRoughnessMapFromTexture(
    source: THREE.Texture,
    theme: MazeTheme,
    repeatX: number,
    repeatY: number,
  ): THREE.CanvasTexture | null {
    const img = source.image as HTMLImageElement | HTMLCanvasElement | undefined;
    if (!img || !img.width || !img.height) return null;

    const size = 256;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    ctx.drawImage(img, 0, 0, size, size);
    const data = ctx.getImageData(0, 0, size, size);
    const px = data.data;
    for (let i = 0; i < px.length; i += 4) {
      const lum = 0.299 * px[i] + 0.587 * px[i + 1] + 0.114 * px[i + 2];
      let rough: number;
      if (theme === 'wwi') {
        // Dark muddy crevices & puddles become glossy wet (55..105); damp duckboards stay rougher (170..225).
        rough = lum < 96 ? 56 + lum * 0.55 : 162 + ((lum - 96) / 159) * 66;
      } else if (theme === 'greek' || theme === 'alexandria') {
        // Smooth stone/marble tile faces get subtle sheen (118..162); dark grout joints stay matte (242).
        rough = lum < 75 ? 242 : 166 - ((lum - 75) / 180) * 48;
      } else {
        // Weathered sandstone tomb slabs (185..246).
        rough = lum < 72 ? 246 : 228 - ((lum - 72) / 183) * 42;
      }
      const v = Math.min(255, Math.max(30, Math.round(rough)));
      px[i] = v;
      px[i + 1] = v;
      px[i + 2] = v;
      px[i + 3] = 255;
    }
    ctx.putImageData(data, 0, 0);

    const roughMap = new THREE.CanvasTexture(canvas);
    roughMap.wrapS = THREE.RepeatWrapping;
    roughMap.wrapT = THREE.RepeatWrapping;
    roughMap.repeat.set(repeatX, repeatY);
    return roughMap;
  }

  /**
   * Injects a branchless ordered Bayer 4x4 screen-door wall cutaway shader into instanced walls
   * so orbiting 360 deg behind a wall cleanly reveals the hero and corridor while keeping base curbs visible.
   */
  private applyWallCutawayShader(material: THREE.MeshStandardMaterial): void {
    const uniforms = this.wallCutawayUniforms;
    material.customProgramCacheKey = () => 'labyrinth-wall-cutaway-v1';
    material.onBeforeCompile = (shader) => {
      shader.uniforms['uHeroPos'] = uniforms.uHeroPos;
      shader.uniforms['uCamPos'] = uniforms.uCamPos;
      shader.uniforms['uCutawayActive'] = uniforms.uCutawayActive;

      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', 'varying vec3 vCutWorldPos;\n#include <common>')
        .replace(
          '#include <project_vertex>',
          `#include <project_vertex>
          vec4 cutLocalPos = vec4( transformed, 1.0 );
          #ifdef USE_INSTANCING
            cutLocalPos = instanceMatrix * cutLocalPos;
          #endif
          vCutWorldPos = ( modelMatrix * cutLocalPos ).xyz;`,
        );

      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <common>',
          `uniform vec3 uHeroPos;
          uniform vec3 uCamPos;
          uniform float uCutawayActive;
          varying vec3 vCutWorldPos;
          #include <common>`,
        )
        .replace(
          '#include <clipping_planes_fragment>',
          `#include <clipping_planes_fragment>
          if (uCutawayActive > 0.5 && vCutWorldPos.y > 0.55) {
            vec3 cutSeg = uHeroPos - uCamPos;
            float cutLenSq = max(dot(cutSeg, cutSeg), 0.001);
            float cutT = dot(vCutWorldPos - uCamPos, cutSeg) / cutLenSq;
            if (cutT > 0.04 && cutT < 0.88) {
              vec3 cutClosest = uCamPos + cutSeg * cutT;
              float cutDist = length(vCutWorldPos - cutClosest);
              float cutFade = 1.0 - smoothstep(0.58, 1.32, cutDist);
              if (cutFade > 0.02) {
                vec2 m4 = floor(mod(gl_FragCoord.xy, 4.0));
                vec2 m2 = mod(m4, 2.0);
                vec2 q2 = floor(m4 * 0.5);
                float bayer = (4.0 * mod(2.0 * m2.x + 3.0 * m2.y, 4.0) + mod(2.0 * q2.x + 3.0 * q2.y, 4.0)) / 16.0;
                if (cutFade * 0.88 > bayer) discard;
              }
            }
          }`,
        );
    };
  }

  /** Lazily generates a soft radial alpha sprite for torch halos and the hero floor pool. */
  private getGlowSpriteTexture(): THREE.CanvasTexture {
    if (this.glowSpriteTex) return this.glowSpriteTex;
    const size = 128;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      const grad = ctx.createRadialGradient(size / 2, size / 2, 2, size / 2, size / 2, size / 2);
      grad.addColorStop(0, 'rgba(255, 255, 240, 1)');
      grad.addColorStop(0.28, 'rgba(255, 215, 130, 0.72)');
      grad.addColorStop(0.62, 'rgba(255, 155, 55, 0.22)');
      grad.addColorStop(1, 'rgba(255, 120, 30, 0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, size, size);
    }
    this.glowSpriteTex = new THREE.CanvasTexture(canvas);
    return this.glowSpriteTex;
  }

  /** Spawns lightweight floating catacomb dust motes (or fine rain drizzle in WWI). */
  private buildAmbientParticles(palette: ThemePalette3D): void {
    const count = palette.isRain ? 220 : 140;
    const positions = new Float32Array(count * 3);
    const velocities = new Float32Array(count * 3);
    const spread = 12;

    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * spread;
      positions[i * 3 + 1] = Math.random() * (WALL_HEIGHT + 0.4) + 0.15;
      positions[i * 3 + 2] = (Math.random() - 0.5) * spread;

      if (palette.isRain) {
        velocities[i * 3] = 0.25;
        velocities[i * 3 + 1] = -(3.4 + Math.random() * 1.8);
        velocities[i * 3 + 2] = 0.18;
      } else {
        velocities[i * 3] = (Math.random() - 0.5) * 0.16;
        velocities[i * 3 + 1] = 0.08 + Math.random() * 0.12;
        velocities[i * 3 + 2] = (Math.random() - 0.5) * 0.16;
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const mat = new THREE.PointsMaterial({
      color: palette.particleColor,
      map: this.getGlowSpriteTexture(),
      size: palette.isRain ? 0.09 : 0.11,
      transparent: true,
      opacity: palette.isRain ? 0.42 : 0.52,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const points = new THREE.Points(geo, mat);
    points.frustumCulled = false;
    points.visible = this.graphicsQuality() !== 'low';
    points.userData['owned'] = true;

    this.ambientParticles = points;
    this.ambientParticleIsRain = palette.isRain;
    this.ambientParticleVelocities = velocities;
    this.worldRoot.add(points);
  }

  private loadTexture(url: string): Promise<THREE.Texture> {
    return new Promise((resolve) => {
      this.textureLoader.load(
        url,
        (tex) => {
          tex.colorSpace = THREE.SRGBColorSpace;
          tex.anisotropy = 4;
          resolve(tex);
        },
        undefined,
        () => {
          const fallback = new THREE.DataTexture(new Uint8Array([95, 76, 54, 255]), 1, 1);
          fallback.needsUpdate = true;
          resolve(fallback);
        },
      );
    });
  }

  /**
   * Trims the outer transparent margin baked into the 2D board wall sprites
   * so 3D wall blocks tile edge-to-edge without black corner seams.
   */
  private cropSeamlessWallTexture(
    raw: THREE.Texture,
    palette: ThemePalette3D,
    theme: MazeTheme,
  ): THREE.Texture {
    const img = raw.image as HTMLImageElement | undefined;
    if (!img || !img.width || !img.height) return raw;

    const size = 256;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    if (!ctx) return raw;

    ctx.fillStyle = `#${palette.wallTop.toString(16).padStart(6, '0')}`;
    ctx.fillRect(0, 0, size, size);

    // WWI wall sprite has a diamond-beveled base and barbed-wire crown; crop cleanly into the solid log section.
    const cropLeft = img.width * (theme === 'wwi' ? 0.08 : 0.05);
    const cropRight = img.width * (theme === 'wwi' ? 0.08 : 0.05);
    const cropTop = img.height * (theme === 'wwi' ? 0.16 : 0.05);
    const cropBottom = img.height * (theme === 'wwi' ? 0.3 : 0.05);
    ctx.drawImage(
      img,
      cropLeft,
      cropTop,
      img.width - cropLeft - cropRight,
      img.height - cropTop - cropBottom,
      0,
      0,
      size,
      size,
    );

    // Subtle ground-contact ambient occlusion at wall base + dark shadow under top cornice.
    const baseAo = ctx.createLinearGradient(0, size * 0.78, 0, size);
    baseAo.addColorStop(0, 'rgba(6, 4, 2, 0)');
    baseAo.addColorStop(1, 'rgba(6, 4, 2, 0.56)');
    ctx.fillStyle = baseAo;
    ctx.fillRect(0, size * 0.78, size, size * 0.22);

    const topAo = ctx.createLinearGradient(0, 0, 0, size * 0.12);
    topAo.addColorStop(0, 'rgba(6, 4, 2, 0.34)');
    topAo.addColorStop(1, 'rgba(6, 4, 2, 0)');
    ctx.fillStyle = topAo;
    ctx.fillRect(0, 0, size, size * 0.12);

    raw.dispose();
    const cropped = new THREE.CanvasTexture(canvas);
    cropped.colorSpace = THREE.SRGBColorSpace;
    cropped.anisotropy = 4;
    return cropped;
  }

  private createWallCapTexture(palette: ThemePalette3D): THREE.CanvasTexture {
    const size = 128;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.fillStyle = '#070504';
      ctx.fillRect(0, 0, size, size);
      ctx.fillStyle = `#${palette.wallTop.toString(16).padStart(6, '0')}`;
      ctx.fillRect(5, 5, size - 10, size - 10);
      ctx.fillStyle = 'rgba(255, 224, 170, 0.06)';
      ctx.fillRect(5, 5, size - 10, 3);
      ctx.fillRect(5, 5, 3, size - 10);
      ctx.fillStyle = 'rgba(0, 0, 0, 0.42)';
      ctx.fillRect(5, size - 9, size - 10, 4);
      ctx.fillRect(size - 9, 5, 4, size - 10);
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  private async placeCorridorProps(
    maze: MazeDto,
    palette: ThemePalette3D,
    theme: MazeTheme,
  ): Promise<void> {
    try {
      const isWwi = theme === 'wwi';
      let torchGltf: GLTF | null = null;
      let shelfGltf: GLTF | null = null;
      if (!isWwi) {
        [torchGltf, shelfGltf] = await Promise.all([
          this.loadGltf(MODEL_PATHS.torch),
          this.loadGltf(MODEL_PATHS.shelf),
        ]);
        if (this.destroyed) return;
      }

      const faces: [number, number][] = [
        [0, 1],
        [1, 0],
        [-1, 0],
        [0, -1],
      ];

      const flameGeo = new THREE.ConeGeometry(0.048, 0.13, 7);
      const flameMat = new THREE.MeshBasicMaterial({ color: 0xeeb050 });
      const haloTex = this.getGlowSpriteTexture();
      const haloMat = new THREE.SpriteMaterial({
        map: haloTex,
        color: palette.torchLight,
        transparent: true,
        opacity: 0.4,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });

      for (let y = 0; y < maze.height; y++) {
        for (let x = 0; x < maze.width; x++) {
          const cell = maze.cells[y][x];
          if (cell === 'WALL' || cell === 'EXIT' || cell === 'WELL') continue;

          const exposed: [number, number][] = [];
          for (const [dx, dy] of faces) {
            const wx = x + dx;
            const wy = y + dy;
            if (
              wx >= 0 &&
              wx < maze.width &&
              wy >= 0 &&
              wy < maze.height &&
              maze.cells[wy][wx] === 'WALL'
            ) {
              exposed.push([dx, dy]);
            }
          }
          if (exposed.length === 0) continue;

          // Pick one deterministic wall face on evenly spaced walkable tiles for symmetry.
          if ((x + y) % 3 === 0) {
            const [dx, dy] = exposed[(x + y) % exposed.length];
            const nx = -dx;
            const nz = -dy;
            const wallCenter = gridToWorld({ x: x + dx, y: y + dy });

            let fixtureGroup: THREE.Group;
            let flame: THREE.Mesh;
            let halo: THREE.Sprite;

            if (isWwi) {
              const lantern = buildWwiWallLantern(haloTex, palette);
              fixtureGroup = lantern.group;
              flame = lantern.flame;
              halo = lantern.halo;
              fixtureGroup.position.set(
                wallCenter.x + nx * (TILE_SIZE / 2),
                1.52,
                wallCenter.z + nz * (TILE_SIZE / 2),
              );
            } else {
              fixtureGroup = new THREE.Group();
              const torchModel = this.normalizeModel(torchGltf!.scene.clone(true), 0.58);
              fixtureGroup.add(torchModel);

              flame = new THREE.Mesh(flameGeo, flameMat);
              flame.position.set(0, 0.56, 0.22);
              flame.userData['owned'] = true;
              fixtureGroup.add(flame);

              halo = new THREE.Sprite(haloMat);
              halo.position.set(0, 0.56, 0.22);
              halo.scale.set(0.36, 0.42, 1);
              halo.userData['owned'] = true;
              fixtureGroup.add(halo);

              fixtureGroup.position.set(
                wallCenter.x + nx * (TILE_SIZE / 2),
                1.38,
                wallCenter.z + nz * (TILE_SIZE / 2),
              );
            }

            fixtureGroup.rotation.y = Math.atan2(nx, nz);
            this.worldRoot.add(fixtureGroup);

            fixtureGroup.updateMatrixWorld(true);
            const flameWorld = new THREE.Vector3();
            flameWorld.setFromMatrixPosition(flame.matrixWorld);
            // Pull the corridor point light slightly out from the wall face to avoid harsh near-wall scorching.
            flameWorld.x += nx * 0.24;
            flameWorld.z += nz * 0.24;

            this.torchAnchors.push({
              position: flameWorld,
              flame,
              halo,
              phase: (x * 1.7 + y * 2.3) % (Math.PI * 2),
            });
          } else if ((x * 5 + y * 3) % 11 === 0) {
            const [dx, dy] = exposed[0];
            const nx = -dx;
            const nz = -dy;
            const wallCenter = gridToWorld({ x: x + dx, y: y + dy });

            if (isWwi) {
              const prop = buildWwiCorridorProp();
              prop.position.set(
                wallCenter.x + nx * (TILE_SIZE / 2),
                0,
                wallCenter.z + nz * (TILE_SIZE / 2),
              );
              prop.rotation.y = Math.atan2(nx, nz);
              this.worldRoot.add(prop);
            } else {
              const shelfModel = this.normalizeModel(shelfGltf!.scene.clone(true), 0.62);
              shelfModel.position.set(
                wallCenter.x + nx * (TILE_SIZE / 2),
                0.92,
                wallCenter.z + nz * (TILE_SIZE / 2),
              );
              shelfModel.rotation.y = Math.atan2(nx, nz);
              this.worldRoot.add(shelfModel);
            }
          }
        }
      }

      // Ensure theme torch color applies immediately to wall light pool.
      for (const l of this.wallTorchLights) {
        l.color.setHex(palette.torchLight);
      }
    } catch (err) {
      console.error('[MazeBoard3d] Failed to place corridor props:', err);
    }
  }

  // ---- Dynamic Entities (Enemies & Gems) --------------------------------
  private async syncEnemies(enemies: EnemyDto[], level: string, theme: MazeTheme): Promise<void> {
    const order = enemyVariantOrder(level);
    const liveIds = new Set(enemies.map((e) => e.id));

    for (const [id, actor] of this.enemyActors.entries()) {
      if (!liveIds.has(id) || actor.theme !== theme) {
        this.disposeGroup(actor.group);
        this.dynamicRoot.remove(actor.group);
        this.enemyActors.delete(id);
        this.enemyTargetKeys.delete(id);
      }
    }

    for (let index = 0; index < enemies.length; index++) {
      const enemy = enemies[index];
      const variant = order[index % order.length] ?? 'minion';
      const blueprint = THEME_ENEMY_BLUEPRINTS[theme][variant];
      const existing = this.enemyActors.get(enemy.id);

      if (existing && existing.theme === theme) {
        const world = gridToWorld(enemy.position);
        const dx = world.x - existing.targetPos.x;
        const dz = world.z - existing.targetPos.z;
        if (Math.hypot(dx, dz) > 0.05) {
          existing.targetYaw = Math.atan2(dx, dz);
          this.spawnStepPuff(existing.group.position, theme);
        }
        existing.targetPos.set(world.x, 0, world.z);
        continue;
      }

      // Avoid double-spawning while GLTF loads asynchronously.
      const guardKey = `${theme}:${enemy.id}:${variant}`;
      if (this.enemyTargetKeys.get(enemy.id) === guardKey) continue;
      this.enemyTargetKeys.set(enemy.id, guardKey);

      try {
        let actor: AnimatedActor;
        const glowTex = this.getGlowSpriteTexture();
        if (
          blueprint.modelKey === 'procedural-wwi' ||
          blueprint.modelKey === 'procedural-raider' ||
          blueprint.modelKey === 'procedural-automaton'
        ) {
          const built =
            blueprint.modelKey === 'procedural-raider'
              ? buildAlexandriaRaiderVisual(glowTex)
              : blueprint.modelKey === 'procedural-automaton'
                ? buildGoldenAutomatonVisual(glowTex)
                : buildWwiSoldierVisual(
                    blueprint.style as 'wwi-infantry' | 'wwi-raider' | 'wwi-patrol',
                    glowTex,
                  );
          const group = new THREE.Group();
          group.add(built.root);
          const world = gridToWorld(enemy.position);
          group.position.set(world.x, 0, world.z);
          const yaw = facingToYaw('down');
          group.rotation.y = yaw;
          actor = {
            group,
            model: built.root,
            mixer: new THREE.AnimationMixer(built.root),
            clips: new Map(),
            activeClip: null,
            oneShotUntil: 0,
            targetPos: new THREE.Vector3(world.x, 0, world.z),
            targetYaw: yaw,
            isMoving: false,
            theme,
            proceduralRig: built.rig,
            vfx: built.vfx,
            alertLevel: 0,
          };
        } else {
          const gltf = await this.loadGltf(MODEL_PATHS[blueprint.modelKey]);
          if (this.destroyed || this.theme() !== theme) return;
          const stillLive = this.enemies().find((e) => e.id === enemy.id);
          if (!stillLive) continue;

          actor = this.buildAnimatedActor(gltf, ENEMY_HEIGHT, stillLive.position, 'down');
          actor.theme = theme;
          actor.mixer.update(0);
          actor.vfx = applyThemeEnemyStyling(actor.group, actor.model, blueprint, glowTex);
          actor.alertLevel = 0;
        }

        // AAA feathered dark contact shadow + engraved theme sigil decal beneath guardian.
        const decal = buildGuardianFloorDecal(blueprint.auraHex, theme);
        actor.group.add(decal);

        this.enemyActors.set(enemy.id, actor);
        this.dynamicRoot.add(actor.group);
      } catch (err) {
        console.error('[MazeBoard3d] Failed to load enemy model:', err);
      }
    }
  }

  private syncGems(gems: GemDto[], theme: MazeTheme): void {
    const palette = THEME_PALETTES_3D[theme];
    const liveIds = new Set(gems.map((g) => g.id));

    for (const [id, gemActor] of this.gemActors.entries()) {
      if (!liveIds.has(id) || gemActor.theme !== theme) {
        this.disposeGroup(gemActor.group);
        this.dynamicRoot.remove(gemActor.group);
        this.gemActors.delete(id);
      }
    }

    gems.forEach((gem, idx) => {
      const world = gridToWorld(gem.position);
      const existing = this.gemActors.get(gem.id);
      if (existing) {
        existing.group.position.set(world.x, 0.72, world.z);
        return;
      }

      const built = buildThemeGem(
        theme,
        palette,
        this.getGlowSpriteTexture(),
        this.sharedGemGeo,
        this.sharedGemRingGeo,
      );
      built.group.position.set(world.x, 0.72, world.z);

      this.gemActors.set(gem.id, {
        group: built.group,
        crystal: built.crystal,
        ring: built.ring,
        halo: built.halo,
        theme,
        phase: idx * 1.1,
      });
      this.dynamicRoot.add(built.group);
    });
  }

  // ---- Animations & Effects ---------------------------------------------
  private switchClip(actor: AnimatedActor, name: string, fadeSeconds = 0.14): void {
    if (!name || actor.activeClip === name) return;
    const next = actor.clips.get(name);
    if (!next) return;

    const prev = actor.activeClip ? actor.clips.get(actor.activeClip) : null;
    next.reset();
    next.setLoop(THREE.LoopRepeat, Infinity);
    next.clampWhenFinished = false;
    next.enabled = true;
    next.play();
    if (prev && prev !== next) {
      next.crossFadeFrom(prev, fadeSeconds, false);
    }
    actor.activeClip = name;
  }

  private playOneShotClip(actor: AnimatedActor, name: string, clampAtEnd = false): void {
    const action = actor.clips.get(name);
    if (!action) return;

    const prev = actor.activeClip ? actor.clips.get(actor.activeClip) : null;
    action.reset();
    action.setLoop(THREE.LoopOnce, 1);
    action.clampWhenFinished = clampAtEnd;
    action.enabled = true;
    action.play();
    if (prev && prev !== action) {
      action.crossFadeFrom(prev, 0.08, false);
    }
    actor.activeClip = name;
    actor.oneShotUntil = this.clockSeconds + action.getClip().duration * 0.85;
  }

  private triggerHurtEffect(): void {
    this.shakeIntensity = 0.24;
    this.hurtFlashTimer = 0.35;
    if (this.heroActor && !this.lost()) {
      this.playOneShotClip(this.heroActor, 'Hit_A');
    }
    this.spawnBurst(this.heroActor?.group.position ?? this.lastHeroWorldPos, 0xff453a, 12);
  }

  private triggerGemEffect(): void {
    if (this.heroActor) {
      this.playOneShotClip(this.heroActor, 'PickUp');
    }
    this.spawnBurst(this.heroActor?.group.position ?? this.lastHeroWorldPos, 0x4df5c8, 16);
  }

  private triggerTeleportEffect(): void {
    this.spawnBurst(this.heroActor?.group.position ?? this.lastHeroWorldPos, 0x35e0d5, 22);
  }

  private spawnBurst(origin: THREE.Vector3, color: number, count: number): void {
    for (let i = 0; i < count; i++) {
      const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 1 });
      const mesh = new THREE.Mesh(this.sharedBurstGeo, mat);
      mesh.position.set(origin.x, 0.75, origin.z);
      const angle = (Math.PI * 2 * i) / count + Math.random() * 0.35;
      const speed = 1.6 + Math.random() * 2.1;
      const velocity = new THREE.Vector3(
        Math.cos(angle) * speed,
        1.8 + Math.random() * 2.0,
        Math.sin(angle) * speed,
      );
      this.effectsRoot.add(mesh);
      this.bursts.push({ mesh, velocity, life: 0, maxLife: 0.65 });
    }
  }

  /** Spawns grounded footstep dust puffs (or wet muddy droplets in WWI trenches). */
  private spawnStepPuff(origin: THREE.Vector3, theme: MazeTheme): void {
    const color =
      theme === 'wwi'
        ? 0x5c4f3d
        : theme === 'greek'
          ? 0xd6d0c0
          : theme === 'alexandria'
            ? 0xc8b99a
            : 0xc29e68;
    const count = theme === 'wwi' ? 6 : 5;
    for (let i = 0; i < count; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color,
        transparent: true,
        opacity: theme === 'wwi' ? 0.72 : 0.48,
      });
      const mesh = new THREE.Mesh(this.sharedBurstGeo, mat);
      mesh.position.set(
        origin.x + (Math.random() - 0.5) * 0.35,
        0.09,
        origin.z + (Math.random() - 0.5) * 0.35,
      );
      mesh.scale.setScalar(0.55);
      const a = Math.random() * Math.PI * 2;
      const spd = 0.45 + Math.random() * 0.75;
      const velocity = new THREE.Vector3(
        Math.cos(a) * spd,
        theme === 'wwi' ? 1.15 + Math.random() * 0.75 : 0.65 + Math.random() * 0.55,
        Math.sin(a) * spd,
      );
      this.effectsRoot.add(mesh);
      this.bursts.push({ mesh, velocity, life: 0, maxLife: 0.34 });
    }
  }

  /** Spawns an expanding golden tactical floor ripple when left-clicking a tile to move. */
  private spawnClickRipple(grid: Position): void {
    const w = gridToWorld(grid);
    const mat = new THREE.MeshBasicMaterial({
      color: THEME_PALETTES_3D[this.theme()].accentGold,
      transparent: true,
      opacity: 0.85,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const mesh = new THREE.Mesh(this.sharedRippleGeo, mat);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(w.x, 0.038, w.z);
    mesh.scale.setScalar(0.32);
    mesh.userData['owned'] = true;
    this.effectsRoot.add(mesh);
    this.clickRipples.push({ mesh, life: 0, maxLife: 0.42 });
  }

  // ---- Render Loop ------------------------------------------------------
  private animate = (now: number): void => {
    if (this.destroyed || !this.renderer) return;
    this.rafId = requestAnimationFrame(this.animate);

    const dt = Math.min((now - this.lastTimestamp) / 1000, 0.05);
    this.lastTimestamp = now;
    this.clockSeconds += dt;

    // 1. Update hero & enemies smooth glide + skeletal animation.
    if (this.heroActor) {
      this.stepActor(this.heroActor, dt, 'Running_A', 'Idle');
    }
    for (const enemy of this.enemyActors.values()) {
      this.stepActor(enemy, dt, 'Walking_A', 'Idle_Combat');
    }

    // 2. Spin & bob faceted gems with subtle sparkle pulse.
    for (const g of this.gemActors.values()) {
      g.crystal.rotation.y += dt * 1.65;
      g.ring.rotation.z += dt * 1.1;
      g.ring.rotation.y -= dt * 0.55;
      g.group.position.y = 0.74 + Math.sin(this.clockSeconds * 2.5 + g.phase) * 0.09;
      const pulse = 0.78 + Math.sin(this.clockSeconds * 4.2 + g.phase) * 0.14;
      g.halo.scale.set(pulse, pulse, 1);
    }

    // 3. Spin loophole rune / astrolabe rings & gently swirl dark well water ripples.
    for (let i = 0; i < this.loopholeRings.length; i++) {
      const ring = this.loopholeRings[i];
      ring.rotation.z += dt * (i % 2 === 0 ? 1.3 : -1.05);
      if (this.theme() === 'alexandria') {
        ring.rotation.y += dt * (i % 2 === 0 ? 0.75 : -0.95);
      }
    }
    for (let i = 0; i < this.wellWaters.length; i++) {
      const water = this.wellWaters[i];
      water.rotation.z += dt * 0.18;
      const mat = water.material as THREE.MeshPhysicalMaterial;
      mat.emissiveIntensity = 0.05 + Math.sin(this.clockSeconds * 2.2 + i) * 0.025;
    }

    // 4. Hero torch light flicker (follows free-look yaw in 1st-person so light tracks where you look).
    const heroPos = this.heroActor?.group.position ?? this.lastHeroWorldPos;
    const heroYaw =
      this.cameraMode() === 'first-person'
        ? this.fpYaw
        : (this.heroActor?.group.rotation.y ?? facingToYaw(this.facing()));
    const fwdX = Math.sin(heroYaw);
    const fwdZ = Math.cos(heroYaw);
    const rightX = fwdZ;
    const rightZ = -fwdX;
    const flicker =
      1 + Math.sin(this.clockSeconds * 11.5) * 0.06 + Math.sin(this.clockSeconds * 23.0) * 0.04;

    this.heroLight.position.set(
      heroPos.x + fwdX * 0.36 + rightX * 0.24,
      1.42 + Math.sin(this.clockSeconds * 9.0) * 0.03,
      heroPos.z + fwdZ * 0.36 + rightZ * 0.24,
    );
    if (this.hurtFlashTimer > 0) {
      this.hurtFlashTimer = Math.max(0, this.hurtFlashTimer - dt);
      this.heroLight.color.setHex(0xff3b30);
      this.heroLight.intensity = 13.5;
    } else {
      const baseColor = THEME_PALETTES_3D[this.theme()].torchLight;
      this.heroLight.color.setHex(baseColor);
      this.heroLight.intensity = 10.2 * flicker;
    }

    for (const anchor of this.torchAnchors) {
      const wave = Math.sin(this.clockSeconds * 14 + anchor.phase);
      const fScale = 0.9 + wave * 0.12;
      anchor.flame.scale.set(fScale, fScale * 1.2, fScale);
      const hScale = 0.36 + wave * 0.05;
      anchor.halo.scale.set(hScale, hScale * 1.15, 1);
    }

    // Re-evaluate nearest wall torches only when hero moves meaningfully (avoids 60fps sorting).
    if (this.torchAnchors.length > 0) {
      if (this.lastTorchSortPos.distanceToSquared(heroPos) > 0.04) {
        this.lastTorchSortPos.copy(heroPos);
        this.refreshNearestTorches(heroPos);
      }

      const activeLightBudget = this.graphicsQuality() === 'low' ? 2 : this.wallTorchLights.length;
      for (let i = 0; i < this.wallTorchLights.length; i++) {
        const light = this.wallTorchLights[i];
        const target = i < activeLightBudget ? this.nearestTorches[i] : undefined;
        if (target) {
          light.position.copy(target.position);
          light.intensity = 2.65 * (0.9 + Math.sin(this.clockSeconds * 10 + target.phase) * 0.1);
        } else {
          light.intensity = 0;
        }
      }
    }

    // 4b. Dynamic AAA rim highlight + proximity alert stance + sweeping flashlights & HDR eye flares.
    let closestGuardian: AnimatedActor | null = null;
    let closestDistSq = 100;
    let minEnemyDist = Infinity;
    for (const enemy of this.enemyActors.values()) {
      const dSq = enemy.group.position.distanceToSquared(heroPos);
      const d = Math.sqrt(dSq);
      if (d < minEnemyDist) minEnemyDist = d;
      if (dSq < closestDistSq) {
        closestDistSq = dSq;
        closestGuardian = enemy;
      }

      const alert = Math.max(0, Math.min(1, (5.2 - d) / 2.8));
      enemy.alertLevel = alert;

      if (enemy.vfx) {
        const phase = enemy.proceduralRig?.phase ?? enemy.group.position.x * 1.7;
        const flarePulse = 0.78 + Math.sin(this.clockSeconds * (4.5 + alert * 5.0) + phase) * 0.22;
        for (const sp of enemy.vfx.flares) {
          (sp.material as THREE.SpriteMaterial).opacity = Math.min(
            1,
            (0.68 + alert * 0.3) * flarePulse,
          );
        }
        if (enemy.vfx.flashlight) {
          const sweepAmp = 0.26 - alert * 0.16;
          enemy.vfx.flashlight.rotation.y = Math.sin(this.clockSeconds * 1.6 + phase) * sweepAmp;
        }
      }
    }
    if (closestGuardian) {
      const gp = closestGuardian.group.position;
      this.guardianRimLight.position.set(gp.x + 0.45, 2.05, gp.z + 0.45);
      this.guardianRimLight.color.setHex(THEME_PALETTES_3D[this.theme()].accentGold);
      this.guardianRimLight.intensity = 3.2;
    } else {
      this.guardianRimLight.intensity = 0;
    }

    // Smooth danger heartbeat tension for crimson edge vignette when Guardian closes in or at 1 life.
    const proxDanger =
      minEnemyDist < 4.6 ? Math.max(0, Math.min(1, (4.6 - minEnemyDist) / 2.6)) : 0;
    const lowLifeDanger = this.lives() <= 1 && !this.won() ? 0.55 : 0;
    const targetDanger = this.lost() ? 0.9 : this.won() ? 0 : Math.max(proxDanger, lowLifeDanger);
    this.currentDangerLevel += (targetDanger - this.currentDangerLevel) * Math.min(1, dt * 4.5);

    // 4c. Drift ambient catacomb dust motes or WWI rain around hero.
    if (this.graphicsQuality() !== 'low') {
      this.updateAmbientParticles(dt, heroPos);
    }

    // 5. Update particle bursts & click-to-move floor ripples.
    for (let i = this.bursts.length - 1; i >= 0; i--) {
      const p = this.bursts[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        this.effectsRoot.remove(p.mesh);
        (p.mesh.material as THREE.Material).dispose();
        this.bursts.splice(i, 1);
        continue;
      }
      p.velocity.y -= 5.5 * dt;
      p.mesh.position.addScaledVector(p.velocity, dt);
      const t = 1 - p.life / p.maxLife;
      (p.mesh.material as THREE.MeshBasicMaterial).opacity = t;
      p.mesh.scale.setScalar(t);
    }

    for (let i = this.clickRipples.length - 1; i >= 0; i--) {
      const rip = this.clickRipples[i];
      rip.life += dt;
      if (rip.life >= rip.maxLife) {
        this.effectsRoot.remove(rip.mesh);
        (rip.mesh.material as THREE.Material).dispose();
        this.clickRipples.splice(i, 1);
        continue;
      }
      const prog = rip.life / rip.maxLife;
      rip.mesh.scale.setScalar(0.32 + prog * 0.92);
      (rip.mesh.material as THREE.MeshBasicMaterial).opacity = (1 - prog) * 0.85;
    }

    // 6. Update camera position & mode smoothly.
    this.updateCamera(dt, heroPos);

    if (this.postFx) {
      this.postFx.render(this.clockSeconds, this.currentDangerLevel);
    } else {
      this.renderer.render(this.scene, this.camera);
    }
  };

  private stepActor(actor: AnimatedActor, dt: number, moveClip: string, idleClip: string): void {
    actor.mixer.update(dt);

    const dist = actor.group.position.distanceTo(actor.targetPos);
    const moveFactor = Math.min(1, dt * 11.5);
    if (dist > 0.01) {
      actor.group.position.lerp(actor.targetPos, moveFactor);
    } else {
      actor.group.position.copy(actor.targetPos);
    }

    const yawDelta = shortestAngleDelta(actor.group.rotation.y, actor.targetYaw);
    actor.group.rotation.y += yawDelta * Math.min(1, dt * 14);

    actor.isMoving = dist > 0.08;
    if (actor.proceduralRig) {
      const rig = actor.proceduralRig;
      const alert = actor.alertLevel ?? 0;
      const alertRaise = -alert * 0.36;
      const damp = Math.max(0, 1 - dt * 10);
      if (actor.isMoving) {
        const stride = Math.sin(this.clockSeconds * 11 + rig.phase);
        rig.leftLeg.rotation.x = stride * 0.52;
        rig.rightLeg.rotation.x = -stride * 0.52;
        if (rig.leftKnee) rig.leftKnee.rotation.x = Math.max(0, -stride) * 0.62;
        if (rig.rightKnee) rig.rightKnee.rotation.x = Math.max(0, stride) * 0.62;
        rig.leftArm.rotation.x = rig.baseLeftArmX + alertRaise - stride * 0.26;
        rig.rightArm.rotation.x = rig.baseRightArmX + alertRaise + stride * 0.26;
        if (rig.leftElbow)
          rig.leftElbow.rotation.x = -0.22 - alert * 0.22 - Math.max(0, stride) * 0.22;
        if (rig.rightElbow)
          rig.rightElbow.rotation.x = -0.22 - alert * 0.22 - Math.max(0, -stride) * 0.22;
        rig.torso.position.y = rig.baseTorsoY + Math.abs(stride) * 0.032;
        rig.torso.rotation.x = 0.06 + alert * 0.1;
      } else {
        const breath = Math.sin(this.clockSeconds * (2.4 + alert * 1.8) + rig.phase);
        rig.leftLeg.rotation.x *= damp;
        rig.rightLeg.rotation.x *= damp;
        if (rig.leftKnee) rig.leftKnee.rotation.x *= damp;
        if (rig.rightKnee) rig.rightKnee.rotation.x *= damp;
        rig.leftArm.rotation.x = rig.baseLeftArmX + alertRaise + breath * 0.04;
        rig.rightArm.rotation.x = rig.baseRightArmX + alertRaise - breath * 0.04;
        if (rig.leftElbow) rig.leftElbow.rotation.x = -0.18 - alert * 0.24;
        if (rig.rightElbow) rig.rightElbow.rotation.x = -0.18 - alert * 0.24;
        rig.torso.position.y = rig.baseTorsoY + breath * 0.015;
        rig.torso.rotation.x = alert * 0.1;
      }
      return;
    }

    if (this.clockSeconds >= actor.oneShotUntil && !this.lost() && !this.won()) {
      const idleCandidates = [idleClip, 'Idle', 'idle', 'Idle_A'];
      const moveCandidates = [moveClip, 'Walking_A', 'Running_A', 'walk', 'run'];
      const resolvedIdle = idleCandidates.find((c) => actor.clips.has(c));
      const resolvedMove = moveCandidates.find((c) => actor.clips.has(c));

      if (actor.isMoving && resolvedMove) {
        const action = actor.clips.get(resolvedMove);
        if (action) action.paused = false;
        this.switchClip(actor, resolvedMove, 0.12);
      } else if (resolvedIdle) {
        const action = actor.clips.get(resolvedIdle);
        if (action) action.paused = false;
        this.switchClip(actor, resolvedIdle, 0.12);
      } else if (resolvedMove) {
        // Models with only walk/run clips (e.g. Grab3D): evaluate frame 0 of walk without crossfade
        // so Armature scale is preserved and mid-stride poses never freeze.
        if (actor.activeClip !== '__idle_pose__') {
          const standClip = actor.clips.has('walk') ? 'walk' : resolvedMove;
          const action = actor.clips.get(standClip);
          actor.mixer.stopAllAction();
          if (action) {
            action.reset();
            action.time = 0;
            action.enabled = true;
            action.setEffectiveWeight(1);
            action.paused = true;
            action.play();
            actor.mixer.update(0);
          }
          actor.activeClip = '__idle_pose__';
        }
      }
    }
  }

  private refreshNearestTorches(heroPos: THREE.Vector3): void {
    const picked: TorchAnchor[] = [];
    const dists: number[] = [];

    for (const anchor of this.torchAnchors) {
      const d = anchor.position.distanceToSquared(heroPos);
      let insertAt = picked.length;
      for (let i = 0; i < picked.length; i++) {
        if (d < dists[i]) {
          insertAt = i;
          break;
        }
      }
      if (insertAt < POOL_TORCH_LIGHT_COUNT) {
        picked.splice(insertAt, 0, anchor);
        dists.splice(insertAt, 0, d);
        if (picked.length > POOL_TORCH_LIGHT_COUNT) {
          picked.pop();
          dists.pop();
        }
      }
    }
    this.nearestTorches = picked;
  }

  private updateAmbientParticles(dt: number, heroPos: THREE.Vector3): void {
    if (!this.ambientParticles || !this.ambientParticleVelocities) return;
    const posAttr = this.ambientParticles.geometry.getAttribute(
      'position',
    ) as THREE.BufferAttribute;
    const arr = posAttr.array as Float32Array;
    const vel = this.ambientParticleVelocities;
    const halfSpread = 6;
    const maxY = WALL_HEIGHT + 0.5;

    this.ambientParticles.position.set(heroPos.x, 0, heroPos.z);

    for (let i = 0; i < arr.length; i += 3) {
      arr[i] += vel[i] * dt;
      arr[i + 1] += vel[i + 1] * dt;
      arr[i + 2] += vel[i + 2] * dt;

      if (arr[i] > halfSpread) arr[i] = -halfSpread;
      else if (arr[i] < -halfSpread) arr[i] = halfSpread;
      if (arr[i + 2] > halfSpread) arr[i + 2] = -halfSpread;
      else if (arr[i + 2] < -halfSpread) arr[i + 2] = halfSpread;

      if (this.ambientParticleIsRain && arr[i + 1] < 0.05) {
        arr[i + 1] = maxY;
      } else if (!this.ambientParticleIsRain && arr[i + 1] > maxY) {
        arr[i + 1] = 0.15;
      }
    }
    posAttr.needsUpdate = true;
  }

  private updateCamera(dt: number, heroPos: THREE.Vector3): void {
    const mode = this.cameraMode();
    if (this.lastCameraMode !== mode) {
      if (mode === 'first-person') {
        const initYaw = this.heroActor?.group.rotation.y ?? facingToYaw(this.facing());
        this.fpYaw = initYaw;
        this.targetFpYaw = initYaw;
        this.fpPitch = 0;
        this.targetFpPitch = 0;
        this.emitFpFacingIfChanged(initYaw);
      } else if (this.lastCameraMode !== null) {
        this.targetOrbitYaw = 0;
        this.targetOrbitPitch = 0;
      }
    }
    this.lastCameraMode = mode;

    const orbitAlpha = Math.min(1, dt * 12);
    this.orbitYaw += (this.targetOrbitYaw - this.orbitYaw) * orbitAlpha;
    this.orbitPitch += (this.targetOrbitPitch - this.orbitPitch) * orbitAlpha;
    this.fpYaw += (this.targetFpYaw - this.fpYaw) * orbitAlpha;
    this.fpPitch += (this.targetFpPitch - this.fpPitch) * orbitAlpha;

    if (this.ceilingMesh) {
      this.ceilingMesh.visible = mode === 'first-person';
    }
    const desiredPos = this.desiredPosScratch;
    const desiredTarget = this.desiredTargetScratch;

    if (mode === 'first-person') {
      if (this.heroActor) this.heroActor.group.visible = false;
      // Completely free-look 1st-person camera: independent of hero movement or facing changes.
      const yaw = this.fpYaw;
      const pitch = clampOrbitPitch(
        -this.fpPitch,
        -FIRST_PERSON_PITCH_LIMIT,
        FIRST_PERSON_PITCH_LIMIT,
      );
      const horizLook = Math.cos(pitch) * 3.0;
      desiredPos.set(heroPos.x, 1.38, heroPos.z);
      desiredTarget.set(
        heroPos.x + Math.sin(yaw) * horizLook,
        1.32 + Math.sin(pitch) * 3.0,
        heroPos.z + Math.cos(yaw) * horizLook,
      );
      if (this.camera.fov !== 68) {
        this.camera.fov = 68;
        this.camera.updateProjectionMatrix();
      }
    } else if (mode === 'close-up') {
      if (this.heroActor) this.heroActor.group.visible = true;
      // 360-degree rotatable over-the-shoulder view that clears nearby walls behind the camera.
      const baseYaw = this.heroActor?.group.rotation.y ?? facingToYaw(this.facing());
      const camAzimuth = baseYaw + Math.PI + this.orbitYaw;
      const camDirX = Math.sin(camAzimuth);
      const camDirZ = Math.cos(camAzimuth);
      const heroGrid = this.hero();
      const backGridX = heroGrid.x + Math.round(camDirX);
      const backGridY = heroGrid.y + Math.round(camDirZ);
      const maze = this.maze();
      const backBlocked =
        backGridX < 0 ||
        backGridX >= maze.width ||
        backGridY < 0 ||
        backGridY >= maze.height ||
        maze.cells[backGridY][backGridX] === 'WALL';

      const baseDist = backBlocked ? 1.45 : 2.1;
      const baseHeight = backBlocked ? 3.85 : 2.5;
      const elev = clampOrbitPitch(
        Math.atan2(baseHeight - 1.0, baseDist) + this.orbitPitch,
        0.2,
        1.38,
      );
      const radius = Math.hypot(baseDist, baseHeight - 1.0);
      const horiz = radius * Math.cos(elev);
      const height = Math.max(1.25, 1.0 + radius * Math.sin(elev));

      desiredPos.set(heroPos.x + camDirX * horiz, height, heroPos.z + camDirZ * horiz);
      desiredTarget.set(heroPos.x - camDirX * 1.15, 1.05, heroPos.z - camDirZ * 1.15);
      if (this.camera.fov !== 56) {
        this.camera.fov = 56;
        this.camera.updateProjectionMatrix();
      }
    } else {
      // 360-degree rotatable & mouse-wheel zoomable 3rd-person camera (double-click resets).
      if (this.heroActor) this.heroActor.group.visible = true;
      this.thirdPersonZoom +=
        (this.targetThirdPersonZoom - this.thirdPersonZoom) * Math.min(1, dt * 10);
      const z = this.thirdPersonZoom;
      const targetScale = Math.min(1, z);

      const theta = this.orbitYaw;
      const dirX = Math.sin(theta);
      const dirZ = Math.cos(theta);
      const heroGrid = this.hero();
      const maze = this.maze();
      const backX = heroGrid.x + Math.round(dirX);
      const backY = heroGrid.y + Math.round(dirZ);
      const behindBlocked =
        backX < 0 ||
        backX >= maze.width ||
        backY < 0 ||
        backY >= maze.height ||
        maze.cells[backY]?.[backX] === 'WALL';

      const baseElev = behindBlocked ? 1.24 : 1.08;
      const elev = clampOrbitPitch(baseElev + this.orbitPitch, 0.36, 1.46);
      const radius = 6.3 * z;
      const horiz = radius * Math.cos(elev);
      const height = Math.max(1.4, radius * Math.sin(elev));

      desiredPos.set(heroPos.x + dirX * horiz, height, heroPos.z + dirZ * horiz);
      const lookAhead = 0.65 * targetScale * Math.cos(elev);
      desiredTarget.set(heroPos.x - dirX * lookAhead, 0.84, heroPos.z - dirZ * lookAhead);
      if (this.camera.fov !== 52) {
        this.camera.fov = 52;
        this.camera.updateProjectionMatrix();
      }
    }

    // Apply user-selected Fog mode (tomb / light / off) and ease fog when zoomed out in 3rd-person.
    const fogMult = fogDensityMultiplier(this.fogMode());
    if (fogMult <= 0) {
      if (this.scene.fog !== null) {
        this.scene.fog = null;
      }
    } else {
      const palette = THEME_PALETTES_3D[this.theme()];
      const baseDensity = palette.fogDensity * fogMult;
      const targetDensity =
        mode === 'third-person' && this.thirdPersonZoom > 1
          ? baseDensity / Math.pow(this.thirdPersonZoom, 0.82)
          : baseDensity;
      if (!(this.scene.fog instanceof THREE.FogExp2)) {
        this.scene.fog = new THREE.FogExp2(palette.fog, targetDensity);
      } else {
        this.scene.fog.color.setHex(palette.fog);
        this.scene.fog.density += (targetDensity - this.scene.fog.density) * Math.min(1, dt * 8);
      }
    }

    // Clamp close-up and low 3rd-person cameras in front of any intervening wall to prevent clipping.
    const shouldClampWall =
      mode === 'close-up' || (mode === 'third-person' && desiredPos.y < WALL_HEIGHT + 2.0);
    if (shouldClampWall && this.wallCollider) {
      this.rayOrigin.set(heroPos.x, 1.25, heroPos.z);
      this.rayDir.subVectors(desiredPos, this.rayOrigin);
      const maxDist = this.rayDir.length();
      if (maxDist > 0.3) {
        this.rayDir.divideScalar(maxDist);
        this.cameraRaycaster.set(this.rayOrigin, this.rayDir);
        this.cameraRaycaster.near = 0.25;
        this.cameraRaycaster.far = maxDist;
        const hits = this.cameraRaycaster.intersectObject(this.wallCollider, false);
        if (hits.length > 0 && hits[0].distance < maxDist) {
          const safeDist = Math.max(0.6, hits[0].distance - 0.35);
          desiredPos.copy(this.rayOrigin).addScaledVector(this.rayDir, safeDist);
        }
      }
    }

    if (!this.cameraPosInitialized) {
      this.camera.position.copy(desiredPos);
      this.cameraTarget.copy(desiredTarget);
      this.cameraPosInitialized = true;
    } else {
      const alpha = Math.min(1, dt * 8.5);
      this.camera.position.lerp(desiredPos, alpha);
      this.cameraTarget.lerp(desiredTarget, alpha);
    }

    // Apply brief trauma shake on damage.
    const renderLook = this.renderLookScratch.copy(this.cameraTarget);
    if (this.shakeIntensity > 0.002) {
      const ox = (Math.random() - 0.5) * this.shakeIntensity;
      const oy = (Math.random() - 0.5) * this.shakeIntensity;
      this.camera.position.x += ox;
      this.camera.position.y += oy;
      renderLook.x += ox * 0.5;
      this.shakeIntensity = Math.max(0, this.shakeIntensity - dt * 1.1);
    }

    this.camera.lookAt(renderLook);

    // Sync smart 360-degree Bayer screen-door wall cutaway shader uniforms.
    this.wallCutawayUniforms.uHeroPos.value.set(heroPos.x, 1.05, heroPos.z);
    this.wallCutawayUniforms.uCamPos.value.copy(this.camera.position);
    this.wallCutawayUniforms.uCutawayActive.value = mode === 'first-person' ? 0.0 : 1.0;
  }

  private disposeMaterialTextures(material: THREE.Material): void {
    const std = material as Partial<THREE.MeshStandardMaterial>;
    const texKeys: Array<'map' | 'bumpMap' | 'roughnessMap' | 'alphaMap'> = [
      'map',
      'bumpMap',
      'roughnessMap',
      'alphaMap',
    ];
    for (const key of texKeys) {
      const tex = std[key];
      if (tex && tex !== this.glowSpriteTex) {
        tex.dispose();
      }
    }
  }

  private disposeGroup(group: THREE.Group, includeSharedGltf = false): void {
    const disposedMats = new Set<THREE.Material>();
    const disposedGeos = new Set<THREE.BufferGeometry>();

    group.traverse((obj) => {
      if (obj instanceof THREE.Mesh || obj instanceof THREE.Points || obj instanceof THREE.Sprite) {
        if (!includeSharedGltf && !obj.userData['owned']) {
          // Dispose per-theme cloned GLTF materials without freeing shared cached GLTF textures/geometry.
          if (obj.userData['clonedMaterials']) {
            const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
            for (const m of mats) {
              if (m && !disposedMats.has(m)) {
                disposedMats.add(m);
                m.dispose();
              }
            }
          }
          return;
        }
        if (
          'geometry' in obj &&
          obj.geometry &&
          !disposedGeos.has(obj.geometry) &&
          obj.geometry !== this.sharedGemGeo &&
          obj.geometry !== this.sharedGemRingGeo &&
          obj.geometry !== this.sharedBurstGeo &&
          obj.geometry !== this.sharedRippleGeo
        ) {
          disposedGeos.add(obj.geometry);
          obj.geometry.dispose();
        }
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        for (const m of mats) {
          if (m && !disposedMats.has(m)) {
            disposedMats.add(m);
            this.disposeMaterialTextures(m);
            m.dispose();
          }
        }
      }
    });
    group.clear();
  }

  private teardown(): void {
    this.destroyed = true;
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this.resizeObserver?.disconnect();
    this.resizeObserver = null;
    if (this.viewportEl) {
      this.viewportEl.removeEventListener('wheel', this.onWheel);
      this.viewportEl.removeEventListener('pointerdown', this.onPointerDown);
      this.viewportEl.removeEventListener('pointermove', this.onPointerMove);
      this.viewportEl.removeEventListener('pointerup', this.onPointerUp);
      this.viewportEl.removeEventListener('pointercancel', this.onPointerUp);
      this.viewportEl.removeEventListener('pointerleave', this.onPointerLeave);
      this.viewportEl.removeEventListener('contextmenu', this.onContextMenu);
      this.viewportEl = null;
    }

    this.disposeGroup(this.worldRoot, true);
    this.disposeGroup(this.dynamicRoot, true);
    this.disposeGroup(this.effectsRoot, true);
    this.sharedGemGeo.dispose();
    this.sharedGemRingGeo.dispose();
    this.sharedBurstGeo.dispose();
    this.sharedRippleGeo.dispose();
    this.glowSpriteTex?.dispose();
    this.glowSpriteTex = null;
    this.pmremTarget?.dispose();
    this.pmremTarget = null;
    this.postFx?.dispose();
    this.postFx = null;

    this.renderer?.dispose();
    this.renderer = null;
  }
}
