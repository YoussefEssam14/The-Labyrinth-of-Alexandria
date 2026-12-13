import {
  AfterViewInit,
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  effect,
  inject,
  input,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import * as THREE from 'three';
import { GLTFLoader, GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { clone as cloneSkinned } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { EnemyDto, GemDto, MazeDto } from '../../../core/api/dtos';
import { MazeTheme } from '../../../core/assets/sprite.types';
import { Position } from '../../../shared/models';
import { Facing } from '../maze-board/maze-board';
import {
  Camera3dMode,
  ENEMY_HEIGHT,
  HERO_HEIGHT,
  THEME_PALETTES_3D,
  TILE_SIZE,
  ThemePalette3D,
  WALL_HEIGHT,
  enemyVariantOrder,
  facingToYaw,
  gridToWorld,
  overviewCameraFrame,
  shortestAngleDelta,
} from './maze-3d.utils';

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
}

interface TorchAnchor {
  position: THREE.Vector3;
  flame: THREE.Mesh;
  phase: number;
}

interface GemActor {
  group: THREE.Group;
  crystal: THREE.Mesh;
  ring: THREE.Mesh;
  phase: number;
}

interface BurstParticle {
  mesh: THREE.Mesh;
  velocity: THREE.Vector3;
  life: number;
  maxLife: number;
}

const MODEL_PATHS = {
  hero: 'assets/models/candidates/queen-rigged.glb',
  minion: 'assets/models/candidates/spartan-warrior.glb',
  warrior: 'assets/models/candidates/mummy-rigged.glb',
  mage: 'assets/models/candidates/skeleton-warrior-rigged.glb',
  torch: 'assets/models/torch-mounted.glb',
  doorway: 'assets/models/wall-doorway.glb',
  pillar: 'assets/models/pillar.glb',
  shelf: 'assets/models/shelf-candles.glb',
} as const;

const BIPED_CLIP_PATHS = {
  Idle: 'assets/models/candidates/m_idle_neutral_01.glb',
  Walking_A: 'assets/models/candidates/m_walk_neutral_01.glb',
  Running_A: 'assets/models/candidates/m_run_neutral_01.glb',
} as const;

const HIDDEN_HERO_NODES = new Set(['1H_Crossbow', '2H_Crossbow', 'Throwable', 'Knife_Offhand']);
const POOL_TORCH_LIGHT_COUNT = 4;

// Gameplay cameras sit a few units from the hero, where dense fog reads as
// atmosphere. The overview cameras are pulled far back to frame the whole
// board, so the same density would erase it; they use a much thinner haze.
const GAMEPLAY_FOG_DENSITY = 0.016;
const OVERVIEW_FOG_DENSITY = 0.0022;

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
    <div class="viewport-3d" #viewport aria-label="3D Maze board">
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
  readonly hurtPulse = input<number>(0);
  readonly gemPulse = input<number>(0);
  readonly teleportPulse = input<number>(0);

  protected readonly webglUnavailable = signal(false);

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
  private scene = new THREE.Scene();
  // Far plane must clear the widest overview framing on narrow/portrait
  // viewports, where the horizontal FOV pushes the camera far back.
  private camera = new THREE.PerspectiveCamera(50, 1, 0.1, 600);
  private worldRoot = new THREE.Group();
  private dynamicRoot = new THREE.Group();
  private effectsRoot = new THREE.Group();

  private hemiLight = new THREE.HemisphereLight(0xffe4b8, 0x3b2817, 1.0);
  private dirLight = new THREE.DirectionalLight(0xfff1d6, 0.72);
  private heroLight = new THREE.PointLight(0xffa64d, 9.0, 18, 1.45);
  private wallTorchLights: THREE.PointLight[] = [];

  private heroActor: AnimatedActor | null = null;
  private heroLanternMat: THREE.MeshBasicMaterial | null = null;
  private readonly enemyActors = new Map<number, AnimatedActor>();
  private readonly enemyTargetKeys = new Map<number, string>();
  private readonly gemActors = new Map<number, GemActor>();
  private readonly torchAnchors: TorchAnchor[] = [];
  private readonly loopholeRings: THREE.Mesh[] = [];
  private readonly bursts: BurstParticle[] = [];

  private resizeObserver: ResizeObserver | null = null;
  private rafId: number | null = null;
  private lastTimestamp = 0;
  private clockSeconds = 0;
  private initialized = false;
  private destroyed = false;

  private lastWorldKey = '';
  /** Invalidates in-flight world builds when the maze or theme changes again. */
  private worldBuildToken = 0;
  private lastHeroWorldPos = new THREE.Vector3();
  private hasHeroInitialPos = false;
  private cameraPosInitialized = false;
  private cameraTarget = new THREE.Vector3();
  private shakeIntensity = 0;
  private hurtFlashTimer = 0;

  private lastHurtPulse = 0;
  private lastGemPulse = 0;
  private lastTeleportPulse = 0;

  private readonly sharedGemGeo = new THREE.OctahedronGeometry(0.26, 0);
  private readonly sharedGemRingGeo = new THREE.TorusGeometry(0.36, 0.024, 8, 28);
  private readonly sharedBurstGeo = new THREE.SphereGeometry(0.06, 6, 6);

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

    // Update hero target position & facing. This also tracks the hero world
    // position before the GLB finishes loading so the camera starts on the
    // actual cell instead of the maze origin.
    effect(() => {
      const pos = this.hero();
      const facing = this.facing();
      if (!this.initialized) return;
      untracked(() => this.updateHeroTargets(pos, facing));
    });

    // Sync enemy actors cleanly by id.
    effect(() => {
      const list = this.enemies();
      const lvl = this.level();
      if (!this.initialized) return;
      untracked(() => void this.syncEnemies(list, lvl));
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

    this.destroyRef.onDestroy(() => this.teardown());
  }

  ngAfterViewInit(): void {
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
    r.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    r.shadowMap.enabled = true;
    r.shadowMap.type = THREE.PCFSoftShadowMap;
    r.toneMapping = THREE.ACESFilmicToneMapping;
    r.toneMappingExposure = 1.25;
    r.outputColorSpace = THREE.SRGBColorSpace;

    this.scene.add(this.worldRoot);
    this.scene.add(this.dynamicRoot);
    this.scene.add(this.effectsRoot);

    this.dirLight.position.set(14, 24, 12);
    this.dirLight.castShadow = false;
    this.scene.add(this.hemiLight, this.dirLight);

    this.heroLight.castShadow = true;
    this.heroLight.shadow.mapSize.set(512, 512);
    this.heroLight.shadow.bias = -0.002;
    this.scene.add(this.heroLight);

    for (let i = 0; i < POOL_TORCH_LIGHT_COUNT; i++) {
      const light = new THREE.PointLight(0xffa64d, 4.2, 9.5, 1.8);
      light.castShadow = false;
      this.scene.add(light);
      this.wallTorchLights.push(light);
    }

    this.updateRendererSize(viewport.clientWidth, viewport.clientHeight);
    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver((entries) => {
        for (const entry of entries) {
          this.updateRendererSize(entry.contentRect.width, entry.contentRect.height);
        }
      });
      this.resizeObserver.observe(viewport);
    }

    this.initialized = true;

    // Anchor the camera on the hero cell immediately; the 3D model itself can
    // take several seconds to download on a cold cache.
    const start = gridToWorld(this.hero());
    this.lastHeroWorldPos.set(start.x, 0, start.z);
    this.hasHeroInitialPos = true;

    const m = this.maze();
    const t = this.theme();
    this.lastWorldKey = `${t}:${m.width}x${m.height}:${m.cells.map((r) => r.join(',')).join(';')}`;
    void this.rebuildMazeWorld(m, t);
    void this.initHeroActor();
    void this.syncEnemies(this.enemies(), this.level());
    this.syncGems(this.gems(), t);

    this.lastTimestamp = performance.now();
    this.animate(this.lastTimestamp);
  }

  private updateRendererSize(width: number, height: number): void {
    if (!this.renderer) return;
    const w = Math.max(1, Math.floor(width));
    const h = Math.max(1, Math.floor(height));
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);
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

  private async initHeroActor(): Promise<void> {
    try {
      const gltf = await this.loadGltf(MODEL_PATHS.hero);
      if (this.destroyed) return;

      const pos = this.hero();
      const actor = this.buildAnimatedActor(
        gltf,
        HERO_HEIGHT,
        pos,
        this.facing(),
        HIDDEN_HERO_NODES,
      );

      // Ground ring softly framing the hero for crisp silhouette readability.
      const baseRing = new THREE.Mesh(
        new THREE.RingGeometry(0.42, 0.5, 28),
        new THREE.MeshBasicMaterial({
          color: THEME_PALETTES_3D[this.theme()].accentGold,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.45,
        }),
      );
      baseRing.rotation.x = -Math.PI / 2;
      baseRing.position.y = 0.02;
      actor.group.add(baseRing);

      this.heroActor = actor;
      this.dynamicRoot.add(actor.group);
      const w = gridToWorld(pos);
      this.lastHeroWorldPos.set(w.x, 0, w.z);
      this.hasHeroInitialPos = true;
    } catch (err) {
      console.error('[MazeBoard3d] Failed to load hero model:', err);
    }
  }

  private updateHeroTargets(pos: Position, facing: Facing): void {
    const w = gridToWorld(pos);
    const nextVec = new THREE.Vector3(w.x, 0, w.z);
    const jumpDist = this.hasHeroInitialPos ? this.lastHeroWorldPos.distanceTo(nextVec) : 0;
    this.lastHeroWorldPos.copy(nextVec);
    this.hasHeroInitialPos = true;

    const actor = this.heroActor;
    if (!actor) return;

    actor.targetYaw = facingToYaw(facing);
    if (jumpDist > TILE_SIZE * 1.55) {
      // Loophole teleport: snap cleanly instead of sliding through walls.
      actor.group.position.copy(nextVec);
      actor.targetPos.copy(nextVec);
      actor.group.rotation.y = actor.targetYaw;
      this.cameraPosInitialized = false;
    } else {
      actor.targetPos.copy(nextVec);
    }
  }

  // ---- World Geometry ---------------------------------------------------
  private async rebuildMazeWorld(maze: MazeDto, theme: MazeTheme): Promise<void> {
    const token = ++this.worldBuildToken;
    this.disposeGroup(this.worldRoot);
    this.torchAnchors.length = 0;
    this.loopholeRings.length = 0;

    const palette = THEME_PALETTES_3D[theme];
    this.applyPalette(palette);

    const worldWidth = maze.width * TILE_SIZE;
    const worldDepth = maze.height * TILE_SIZE;
    const centerX = ((maze.width - 1) * TILE_SIZE) / 2;
    const centerZ = ((maze.height - 1) * TILE_SIZE) / 2;

    // 1. Symmetrical flagstone floor spanning the exact grid footprint.
    const floorTex = this.createFlagstoneTexture(palette, maze.width, maze.height);
    const floorGeo = new THREE.PlaneGeometry(worldWidth, worldDepth);
    const floorMat = new THREE.MeshStandardMaterial({
      map: floorTex,
      roughness: 0.9,
      metalness: 0.04,
    });
    const floorMesh = new THREE.Mesh(floorGeo, floorMat);
    floorMesh.rotation.x = -Math.PI / 2;
    floorMesh.position.set(centerX, 0, centerZ);
    floorMesh.receiveShadow = true;
    floorMesh.userData['owned'] = true;
    this.worldRoot.add(floorMesh);

    // 1b. Open themed courtyard around the maze so the overview cameras read a
    // real outdoor site instead of a black void.
    // Wide enough that even a narrow portrait viewport's overview camera lands
    // on paving instead of the plane's edge (portrait pushes the camera back).
    const courtMargin = TILE_SIZE * 56;
    const courtWidth = worldWidth + courtMargin * 2;
    const courtDepth = worldDepth + courtMargin * 2;
    const courtTex = this.createCourtyardTexture(palette);
    courtTex.repeat.set(
      Math.max(1, Math.round(courtWidth / (TILE_SIZE * 4))),
      Math.max(1, Math.round(courtDepth / (TILE_SIZE * 4))),
    );
    const courtMat = new THREE.MeshStandardMaterial({
      map: courtTex,
      roughness: 0.97,
      metalness: 0.02,
    });
    const courtyard = new THREE.Mesh(new THREE.PlaneGeometry(courtWidth, courtDepth), courtMat);
    courtyard.rotation.x = -Math.PI / 2;
    courtyard.position.set(centerX, -0.05, centerZ);
    courtyard.receiveShadow = true;
    courtyard.userData['owned'] = true;
    this.worldRoot.add(courtyard);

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

    // 3. Instanced walls with theme texture + flush stone top cornice.
    if (wallCoords.length > 0) {
      const rawWallTex = await this.loadTexture(`assets/themes/${theme}/board/wall.png`);
      if (this.destroyed || token !== this.worldBuildToken) {
        rawWallTex.dispose();
        return;
      }
      const wallTex = this.cropSeamlessWallTexture(rawWallTex, palette);

      const sideMat = new THREE.MeshStandardMaterial({
        map: wallTex,
        roughness: 0.86,
        metalness: 0.06,
      });
      const wallCapTex = this.createWallCapTexture(palette);
      const topMat = new THREE.MeshStandardMaterial({
        map: wallCapTex,
        roughness: 0.9,
        metalness: 0.05,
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
        roughness: 0.88,
        metalness: 0.06,
      });
      const caps = new THREE.InstancedMesh(capGeo, capMat, wallCoords.length);
      caps.receiveShadow = true;

      const dummy = new THREE.Object3D();
      wallCoords.forEach((p, i) => {
        const w = gridToWorld(p);
        dummy.position.set(w.x, WALL_HEIGHT / 2, w.z);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        walls.setMatrixAt(i, dummy.matrix);

        dummy.position.set(w.x, WALL_HEIGHT + 0.04, w.z);
        dummy.updateMatrix();
        caps.setMatrixAt(i, dummy.matrix);
      });
      walls.instanceMatrix.needsUpdate = true;
      caps.instanceMatrix.needsUpdate = true;
      walls.userData['owned'] = true;
      caps.userData['owned'] = true;
      this.worldRoot.add(walls, caps);
    }

    // 4. Build special tiles (centered per grid cell).
    for (const well of wellCoords) {
      this.worldRoot.add(this.buildWellMesh(well, palette));
    }
    for (const lp of loopholeCoords) {
      this.worldRoot.add(this.buildLoopholeMesh(lp, palette));
    }
    for (const ent of entranceCoords) {
      this.worldRoot.add(this.buildEntranceMesh(ent, palette));
    }

    // 5. Async 3D dungeon props (exit doorway + wall-mounted torches & candle shelves).
    await Promise.all([
      ...exitCoords.map((ex) => this.buildExitProp(ex, maze, palette, token)),
      this.placeCorridorProps(maze, palette, token),
    ]);
  }

  private applyPalette(palette: ThemePalette3D): void {
    // Lift the surround toward the theme sky so the courtyard around the maze
    // is visible instead of fading into a near-black void.
    const skyTint = new THREE.Color(palette.hemiSky);
    const sky = new THREE.Color(palette.background).lerp(skyTint, 0.16);
    const fog = new THREE.Color(palette.fog).lerp(skyTint, 0.10);

    this.scene.background = sky;
    this.scene.fog = new THREE.FogExp2(fog.getHex(), GAMEPLAY_FOG_DENSITY);
    this.hemiLight.color.setHex(palette.hemiSky);
    this.hemiLight.groundColor.setHex(palette.hemiGround);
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

  /**
   * Lighter outdoor paving for the courtyard ring around the maze. Shares the
   * theme family colours but is washed toward the sky tint so it reads as open
   * ground rather than the darker dungeon floor.
   */
  private createCourtyardTexture(palette: ThemePalette3D): THREE.CanvasTexture {
    const size = 256;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');

    const skyTint = new THREE.Color(palette.hemiSky);
    const base = new THREE.Color(palette.floorBase).lerp(skyTint, 0.18);
    const slabA = base.getStyle();
    const slabB = base.clone().multiplyScalar(0.93).getStyle();
    const grout = new THREE.Color(palette.floorGrout).lerp(skyTint, 0.08).getStyle();

    if (ctx) {
      ctx.fillStyle = grout;
      ctx.fillRect(0, 0, size, size);

      const half = size / 2;
      const pad = 4;
      for (let qy = 0; qy < 2; qy++) {
        for (let qx = 0; qx < 2; qx++) {
          ctx.fillStyle = (qx + qy) % 2 === 0 ? slabA : slabB;
          ctx.fillRect(qx * half + pad, qy * half + pad, half - pad * 2, half - pad * 2);
        }
      }
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return tex;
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

    const cropX = img.width * 0.05;
    const cropY = img.height * 0.05;
    ctx.drawImage(
      img,
      cropX,
      cropY,
      img.width - cropX * 2,
      img.height - cropY * 2,
      0,
      0,
      size,
      size,
    );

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
      ctx.fillStyle = palette.floorGrout;
      ctx.fillRect(0, 0, size, size);
      ctx.fillStyle = palette.floorBase;
      ctx.fillRect(6, 6, size - 12, size - 12);
      ctx.fillStyle = 'rgba(255, 232, 185, 0.14)';
      ctx.fillRect(6, 6, size - 12, 4);
      ctx.fillRect(6, 6, 4, size - 12);
      ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
      ctx.fillRect(6, size - 10, size - 12, 4);
      ctx.fillRect(size - 10, 6, 4, size - 12);
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  private buildWellMesh(pos: Position, palette: ThemePalette3D): THREE.Group {
    const w = gridToWorld(pos);
    const group = new THREE.Group();
    group.position.set(w.x, 0, w.z);

    const stoneMat = new THREE.MeshStandardMaterial({ color: 0x5c554b, roughness: 0.88 });
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x4b321d, roughness: 0.85 });

    const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.64, 0.44, 16, 1, true), stoneMat);
    rim.position.y = 0.22;
    rim.castShadow = true;
    rim.receiveShadow = true;

    const lip = new THREE.Mesh(new THREE.TorusGeometry(0.58, 0.07, 8, 20), stoneMat);
    lip.rotation.x = Math.PI / 2;
    lip.position.y = 0.44;
    lip.castShadow = true;

    const voidDisk = new THREE.Mesh(
      new THREE.CircleGeometry(0.53, 18),
      new THREE.MeshBasicMaterial({ color: 0x040708 }),
    );
    voidDisk.rotation.x = -Math.PI / 2;
    voidDisk.position.y = 0.04;

    const glowRing = new THREE.Mesh(
      new THREE.RingGeometry(0.32, 0.52, 20),
      new THREE.MeshBasicMaterial({
        color: palette.wellGlow,
        transparent: true,
        opacity: 0.42,
        side: THREE.DoubleSide,
      }),
    );
    glowRing.rotation.x = -Math.PI / 2;
    glowRing.position.y = 0.05;

    // Symmetrical wooden well arch.
    const postGeo = new THREE.CylinderGeometry(0.05, 0.05, 0.9, 8);
    const postL = new THREE.Mesh(postGeo, woodMat);
    postL.position.set(-0.52, 0.82, 0);
    const postR = new THREE.Mesh(postGeo, woodMat);
    postR.position.set(0.52, 0.82, 0);
    const beam = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.08, 0.09), woodMat);
    beam.position.set(0, 1.24, 0);

    group.add(rim, lip, voidDisk, glowRing, postL, postR, beam);
    return group;
  }

  private buildLoopholeMesh(pos: Position, palette: ThemePalette3D): THREE.Group {
    const w = gridToWorld(pos);
    const group = new THREE.Group();
    group.position.set(w.x, 0, w.z);

    const outer = new THREE.Mesh(
      new THREE.TorusGeometry(0.62, 0.05, 10, 32),
      new THREE.MeshStandardMaterial({
        color: palette.portalCyan,
        emissive: palette.portalCyan,
        emissiveIntensity: 1.4,
        roughness: 0.25,
      }),
    );
    outer.rotation.x = Math.PI / 2;
    outer.position.y = 0.04;

    const inner = new THREE.Mesh(
      new THREE.TorusGeometry(0.4, 0.032, 8, 24),
      new THREE.MeshBasicMaterial({
        color: 0xbefcf9,
        transparent: true,
        opacity: 0.85,
      }),
    );
    inner.rotation.x = Math.PI / 2;
    inner.position.y = 0.05;
    this.loopholeRings.push(inner);

    const beam = new THREE.Mesh(
      new THREE.CylinderGeometry(0.45, 0.58, 0.8, 24, 1, true),
      new THREE.MeshBasicMaterial({
        color: palette.portalCyan,
        transparent: true,
        opacity: 0.14,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    beam.position.y = 0.4;

    group.add(outer, inner, beam);
    return group;
  }

  private buildEntranceMesh(pos: Position, palette: ThemePalette3D): THREE.Group {
    const w = gridToWorld(pos);
    const group = new THREE.Group();
    group.position.set(w.x, 0, w.z);

    const medallion = new THREE.Mesh(
      new THREE.RingGeometry(0.48, 0.66, 24),
      new THREE.MeshBasicMaterial({
        color: palette.accentGold,
        transparent: true,
        opacity: 0.5,
        side: THREE.DoubleSide,
      }),
    );
    medallion.rotation.x = -Math.PI / 2;
    medallion.position.y = 0.02;
    group.add(medallion);
    return group;
  }

  private async buildExitProp(
    pos: Position,
    maze: MazeDto,
    palette: ThemePalette3D,
    token: number,
  ): Promise<void> {
    try {
      const [doorGltf, pillarGltf] = await Promise.all([
        this.loadGltf(MODEL_PATHS.doorway),
        this.loadGltf(MODEL_PATHS.pillar),
      ]);
      if (this.destroyed || token !== this.worldBuildToken) return;

      const w = gridToWorld(pos);
      const group = new THREE.Group();
      group.position.set(w.x, 0, w.z);

      // Orient the doorway facing the adjacent non-wall cell.
      const dirs: [number, number, number][] = [
        [0, 1, 0],
        [0, -1, Math.PI],
        [1, 0, Math.PI / 2],
        [-1, 0, -Math.PI / 2],
      ];
      let yaw = 0;
      for (const [dx, dy, angle] of dirs) {
        const nx = pos.x + dx;
        const ny = pos.y + dy;
        if (
          nx >= 0 &&
          nx < maze.width &&
          ny >= 0 &&
          ny < maze.height &&
          maze.cells[ny][nx] !== 'WALL'
        ) {
          yaw = angle;
          break;
        }
      }
      group.rotation.y = yaw;

      const doorScene = doorGltf.scene.clone(true);
      doorScene.traverse((obj) => {
        if (obj.name === 'wall_doorway_door') {
          obj.visible = false;
        }
      });
      // Original doorway is 4m wide x 4m tall; scale cleanly to TILE_SIZE x WALL_HEIGHT.
      doorScene.scale.set(0.48, 0.55, 0.48);
      group.add(doorScene);

      const portalGlow = new THREE.Mesh(
        new THREE.PlaneGeometry(0.95, 1.45),
        new THREE.MeshBasicMaterial({
          color: palette.accentGold,
          transparent: true,
          opacity: 0.72,
          side: THREE.DoubleSide,
        }),
      );
      portalGlow.userData['owned'] = true;
      portalGlow.position.set(0, 0.85, 0.04);
      group.add(portalGlow);

      for (const side of [-0.76, 0.76]) {
        const pillar = this.normalizeModel(pillarGltf.scene.clone(true), WALL_HEIGHT * 0.95);
        pillar.scale.multiplyScalar(0.85);
        pillar.position.set(side, 0, 0.25);
        group.add(pillar);
      }

      const exitBeacon = new THREE.PointLight(palette.accentGold, 5.5, 10, 1.6);
      exitBeacon.position.set(0, 1.5, 0.6);
      group.add(exitBeacon);

      this.worldRoot.add(group);
    } catch (err) {
      console.error('[MazeBoard3d] Failed to load exit doorway:', err);
    }
  }

  private async placeCorridorProps(
    maze: MazeDto,
    palette: ThemePalette3D,
    token: number,
  ): Promise<void> {
    try {
      const [torchGltf, shelfGltf] = await Promise.all([
        this.loadGltf(MODEL_PATHS.torch),
        this.loadGltf(MODEL_PATHS.shelf),
      ]);
      if (this.destroyed || token !== this.worldBuildToken) return;

      const faces: [number, number][] = [
        [0, 1],
        [1, 0],
        [-1, 0],
        [0, -1],
      ];

      const flameGeo = new THREE.SphereGeometry(0.085, 8, 8);
      const flameMat = new THREE.MeshBasicMaterial({ color: 0xffd26a });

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
            // Normal points from neighbor wall (x+dx, y+dy) back into walkable cell (x, y).
            const nx = -dx;
            const nz = -dy;
            const wallCenter = gridToWorld({ x: x + dx, y: y + dy });

            const torchGroup = new THREE.Group();
            const torchModel = this.normalizeModel(torchGltf.scene.clone(true), 0.58);
            torchGroup.add(torchModel);

            const flame = new THREE.Mesh(flameGeo, flameMat);
            flame.position.set(0, 0.52, 0.22);
            torchGroup.add(flame);

            torchGroup.position.set(
              wallCenter.x + nx * (TILE_SIZE / 2),
              1.38,
              wallCenter.z + nz * (TILE_SIZE / 2),
            );
            torchGroup.rotation.y = Math.atan2(nx, nz);
            this.worldRoot.add(torchGroup);

            torchGroup.updateMatrixWorld(true);
            const flameWorld = new THREE.Vector3();
            flameWorld.setFromMatrixPosition(flame.matrixWorld);

            this.torchAnchors.push({
              position: flameWorld,
              flame,
              phase: (x * 1.7 + y * 2.3) % (Math.PI * 2),
            });
          } else if ((x * 5 + y * 3) % 11 === 0) {
            const [dx, dy] = exposed[0];
            const nx = -dx;
            const nz = -dy;
            const wallCenter = gridToWorld({ x: x + dx, y: y + dy });

            const shelfModel = this.normalizeModel(shelfGltf.scene.clone(true), 0.62);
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

      // Ensure theme torch color applies immediately to wall light pool.
      for (const l of this.wallTorchLights) {
        l.color.setHex(palette.torchLight);
      }
    } catch (err) {
      console.error('[MazeBoard3d] Failed to place corridor props:', err);
    }
  }

  // ---- Dynamic Entities (Enemies & Gems) --------------------------------
  private async syncEnemies(enemies: EnemyDto[], level: string): Promise<void> {
    const order = enemyVariantOrder(level);
    const liveIds = new Set(enemies.map((e) => e.id));

    for (const [id, actor] of this.enemyActors.entries()) {
      if (!liveIds.has(id)) {
        this.disposeGroup(actor.group);
        this.dynamicRoot.remove(actor.group);
        this.enemyActors.delete(id);
        this.enemyTargetKeys.delete(id);
      }
    }

    for (let index = 0; index < enemies.length; index++) {
      const enemy = enemies[index];
      const variant = order[index % order.length] ?? 'minion';
      const existing = this.enemyActors.get(enemy.id);

      if (existing) {
        const world = gridToWorld(enemy.position);
        const dx = world.x - existing.targetPos.x;
        const dz = world.z - existing.targetPos.z;
        if (Math.hypot(dx, dz) > 0.05) {
          existing.targetYaw = Math.atan2(dx, dz);
        }
        existing.targetPos.set(world.x, 0, world.z);
        continue;
      }

      // Avoid double-spawning while GLTF loads asynchronously.
      const guardKey = `${enemy.id}:${variant}`;
      if (this.enemyTargetKeys.get(enemy.id) === guardKey) continue;
      this.enemyTargetKeys.set(enemy.id, guardKey);

      try {
        const gltf = await this.loadGltf(MODEL_PATHS[variant]);
        if (this.destroyed) return;
        const stillLive = this.enemies().find((e) => e.id === enemy.id);
        if (!stillLive) continue;

        const actor = this.buildAnimatedActor(gltf, ENEMY_HEIGHT, stillLive.position, 'down');
        const aura = new THREE.Mesh(
          new THREE.RingGeometry(0.4, 0.5, 24),
          new THREE.MeshBasicMaterial({
            color: variant === 'mage' ? 0xb85cff : variant === 'warrior' ? 0xff4b4b : 0xff7847,
            side: THREE.DoubleSide,
            transparent: true,
            opacity: 0.55,
          }),
        );
        aura.rotation.x = -Math.PI / 2;
        aura.position.y = 0.02;
        actor.group.add(aura);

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
      if (!liveIds.has(id)) {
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

      const group = new THREE.Group();
      group.position.set(world.x, 0.72, world.z);

      const crystalMat = new THREE.MeshStandardMaterial({
        color: 0x3bf0c5,
        emissive: 0x168d76,
        emissiveIntensity: 0.9,
        roughness: 0.15,
        metalness: 0.25,
      });
      const crystal = new THREE.Mesh(this.sharedGemGeo, crystalMat);
      crystal.scale.set(0.95, 1.4, 0.95);
      crystal.castShadow = true;

      const ringMat = new THREE.MeshBasicMaterial({
        color: palette.accentGold,
        transparent: true,
        opacity: 0.75,
      });
      const ring = new THREE.Mesh(this.sharedGemRingGeo, ringMat);
      ring.rotation.x = Math.PI / 2.6;

      group.add(crystal, ring);
      this.gemActors.set(gem.id, { group, crystal, ring, phase: idx * 1.1 });
      this.dynamicRoot.add(group);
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

    // 2. Spin & bob gems.
    for (const g of this.gemActors.values()) {
      g.crystal.rotation.y += dt * 2.1;
      g.ring.rotation.z += dt * 1.4;
      g.group.position.y = 0.72 + Math.sin(this.clockSeconds * 2.8 + g.phase) * 0.1;
    }

    // 3. Spin loophole inner rune rings.
    for (const ring of this.loopholeRings) {
      ring.rotation.z += dt * 1.3;
    }

    // 4. Hero torch light flicker & pooled wall torchlights closest to hero.
    const heroPos = this.heroActor?.group.position ?? this.lastHeroWorldPos;
    const flicker =
      1 +
      Math.sin(this.clockSeconds * 11.5) * 0.06 +
      Math.sin(this.clockSeconds * 23.0) * 0.04;

    this.heroLight.position.set(heroPos.x, 1.72, heroPos.z);
    if (this.hurtFlashTimer > 0) {
      this.hurtFlashTimer = Math.max(0, this.hurtFlashTimer - dt);
      this.heroLight.color.setHex(0xff3b30);
      this.heroLight.intensity = 12.0;
    } else {
      const baseColor = THEME_PALETTES_3D[this.theme()].torchLight;
      this.heroLight.color.setHex(baseColor);
      this.heroLight.intensity = 9.0 * flicker;
    }

    for (const anchor of this.torchAnchors) {
      const fScale = 0.88 + Math.sin(this.clockSeconds * 14 + anchor.phase) * 0.18;
      anchor.flame.scale.set(fScale, fScale * 1.25, fScale);
    }

    if (this.torchAnchors.length > 0) {
      const sorted = [...this.torchAnchors]
        .sort((a, b) => a.position.distanceToSquared(heroPos) - b.position.distanceToSquared(heroPos))
        .slice(0, POOL_TORCH_LIGHT_COUNT);

      for (let i = 0; i < this.wallTorchLights.length; i++) {
        const light = this.wallTorchLights[i];
        const target = sorted[i];
        if (target) {
          light.position.copy(target.position);
          light.intensity = 4.2 * (0.9 + Math.sin(this.clockSeconds * 10 + target.phase) * 0.12);
        } else {
          light.intensity = 0;
        }
      }
    }

    // 5. Update particle bursts.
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

    // 6. Update camera position & mode smoothly.
    this.updateCamera(dt, heroPos);

    this.renderer.render(this.scene, this.camera);
  };

  private stepActor(
    actor: AnimatedActor,
    dt: number,
    moveClip: string,
    idleClip: string,
  ): void {
    actor.mixer.update(dt);

    const diffPos = actor.targetPos.clone().sub(actor.group.position);
    const dist = diffPos.length();
    const moveFactor = Math.min(1, dt * 11.5);
    if (dist > 0.01) {
      actor.group.position.lerp(actor.targetPos, moveFactor);
    } else {
      actor.group.position.copy(actor.targetPos);
    }

    const yawDelta = shortestAngleDelta(actor.group.rotation.y, actor.targetYaw);
    actor.group.rotation.y += yawDelta * Math.min(1, dt * 14);

    actor.isMoving = dist > 0.08;
    if (this.clockSeconds >= actor.oneShotUntil && !this.lost() && !this.won()) {
      const idleCandidates = [idleClip, 'Idle', 'Idle_A'];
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

  private setFogDensity(density: number): void {
    const fog = this.scene.fog;
    if (fog instanceof THREE.FogExp2 && fog.density !== density) {
      fog.density = density;
    }
  }

  private updateCamera(dt: number, heroPos: THREE.Vector3): void {
    const mode = this.cameraMode();
    const isOverview = mode === 'isometric' || mode === 'top-down';
    this.setFogDensity(isOverview ? OVERVIEW_FOG_DENSITY : GAMEPLAY_FOG_DENSITY);
    const desiredPos = new THREE.Vector3();
    const desiredTarget = new THREE.Vector3();

    if (mode === 'first-person') {
      if (this.heroActor) this.heroActor.group.visible = false;
      const yaw = this.heroActor?.group.rotation.y ?? facingToYaw(this.facing());
      desiredPos.set(heroPos.x, 1.38, heroPos.z);
      desiredTarget.set(heroPos.x + Math.sin(yaw) * 3.0, 1.24, heroPos.z + Math.cos(yaw) * 3.0);
      if (this.camera.fov !== 68) {
        this.camera.fov = 68;
        this.camera.updateProjectionMatrix();
      }
    } else if (mode === 'close-up') {
      if (this.heroActor) this.heroActor.group.visible = true;
      // Over-the-shoulder view looking along hero facing when corridor behind is open,
      // rising above WALL_HEIGHT if a wall sits immediately behind the hero.
      const yaw = this.heroActor?.group.rotation.y ?? facingToYaw(this.facing());
      const fwdX = Math.sin(yaw);
      const fwdZ = Math.cos(yaw);
      const heroGrid = this.hero();
      const backGridX = heroGrid.x - Math.round(fwdX);
      const backGridY = heroGrid.y - Math.round(fwdZ);
      const maze = this.maze();
      const backBlocked =
        backGridX < 0 ||
        backGridX >= maze.width ||
        backGridY < 0 ||
        backGridY >= maze.height ||
        maze.cells[backGridY][backGridX] === 'WALL';

      const camDist = backBlocked ? 1.35 : 1.85;
      const camHeight = backBlocked ? 4.2 : 2.55;
      desiredPos.set(heroPos.x - fwdX * camDist, camHeight, heroPos.z - fwdZ * camDist);
      desiredTarget.set(heroPos.x + fwdX * 1.4, 1.05, heroPos.z + fwdZ * 1.4);
      if (this.camera.fov !== 56) {
        this.camera.fov = 56;
        this.camera.updateProjectionMatrix();
      }
    } else if (mode === 'isometric' || mode === 'top-down') {
      // Whole-maze overview: static framing with the hero still visible.
      if (this.heroActor) this.heroActor.group.visible = true;
      const maze = this.maze();
      const frame = overviewCameraFrame(maze.width, maze.height, mode, this.camera.aspect);
      desiredPos.set(frame.position.x, frame.position.y, frame.position.z);
      desiredTarget.set(frame.target.x, frame.target.y, frame.target.z);
      if (this.camera.fov !== frame.fov) {
        this.camera.fov = frame.fov;
        this.camera.updateProjectionMatrix();
      }
    } else {
      // third-person elevated chase view: pull steeper & closer when a south wall sits behind the hero
      // so the foreground wall never clips into the lower viewport or obscures the hero.
      if (this.heroActor) this.heroActor.group.visible = true;
      const heroGrid = this.hero();
      const maze = this.maze();
      const southY = heroGrid.y + 1;
      const southBlocked =
        southY >= maze.height ||
        (heroGrid.x >= 0 && heroGrid.x < maze.width && maze.cells[southY]?.[heroGrid.x] === 'WALL');

      if (southBlocked) {
        desiredPos.set(heroPos.x, 6.2, heroPos.z + 1.65);
        desiredTarget.set(heroPos.x, 0.85, heroPos.z - 0.25);
      } else {
        desiredPos.set(heroPos.x, 5.6, heroPos.z + 2.8);
        desiredTarget.set(heroPos.x, 0.8, heroPos.z - 0.7);
      }
      if (this.camera.fov !== 52) {
        this.camera.fov = 52;
        this.camera.updateProjectionMatrix();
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
    const renderLook = this.cameraTarget.clone();
    if (this.shakeIntensity > 0.002) {
      const ox = (Math.random() - 0.5) * this.shakeIntensity;
      const oy = (Math.random() - 0.5) * this.shakeIntensity;
      this.camera.position.x += ox;
      this.camera.position.y += oy;
      renderLook.x += ox * 0.5;
      this.shakeIntensity = Math.max(0, this.shakeIntensity - dt * 1.1);
    }

    this.camera.lookAt(renderLook);
  }

  private disposeGroup(group: THREE.Group, includeSharedGltf = false): void {
    group.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        if (!includeSharedGltf && !obj.userData['owned']) {
          return;
        }
        if (
          obj.geometry !== this.sharedGemGeo &&
          obj.geometry !== this.sharedGemRingGeo &&
          obj.geometry !== this.sharedBurstGeo
        ) {
          obj.geometry.dispose();
        }
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        for (const m of mats) {
          if (m) m.dispose();
        }
      }
    });
    group.clear();
  }

  private teardown(): void {
    this.destroyed = true;
    this.worldBuildToken++;
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this.resizeObserver?.disconnect();
    this.resizeObserver = null;

    this.disposeGroup(this.worldRoot, true);
    this.disposeGroup(this.dynamicRoot, true);
    this.disposeGroup(this.effectsRoot, true);
    this.sharedGemGeo.dispose();
    this.sharedGemRingGeo.dispose();
    this.sharedBurstGeo.dispose();

    this.renderer?.dispose();
    this.renderer = null;
  }
}
