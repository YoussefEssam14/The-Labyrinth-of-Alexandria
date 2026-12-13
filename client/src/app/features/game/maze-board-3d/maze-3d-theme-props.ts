import * as THREE from 'three';
import { MazeTheme } from '../../../core/assets/sprite.types';
import { Position } from '../../../shared/models';
import { ENEMY_HEIGHT, HERO_HEIGHT, HeroSkin, ThemePalette3D, gridToWorld } from './maze-3d.utils';

export type EnemyVariant = 'minion' | 'warrior' | 'mage';

export interface ThemeGemBuild {
  group: THREE.Group;
  crystal: THREE.Object3D;
  ring: THREE.Object3D;
  halo: THREE.Sprite;
}

export interface ThemeWellBuild {
  group: THREE.Group;
  waterMesh: THREE.Mesh;
}

export interface ThemeLoopholeBuild {
  group: THREE.Group;
  animatedRings: THREE.Object3D[];
}

export interface ProceduralBipedRig {
  torso: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  leftKnee?: THREE.Group;
  rightKnee?: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftElbow?: THREE.Group;
  rightElbow?: THREE.Group;
  baseTorsoY: number;
  baseLeftArmX: number;
  baseRightArmX: number;
  phase: number;
}

export interface GuardianVfx {
  flares: THREE.Sprite[];
  flashlight?: THREE.Object3D;
}

export type RetainedEnemyModelKey =
  | 'spartan'
  | 'mummy'
  | 'skeleton'
  | 'procedural-raider'
  | 'procedural-automaton'
  | 'procedural-wwi';

export interface ThemeEnemyBlueprint {
  modelKey: RetainedEnemyModelKey;
  tintHex?: number;
  metalnessBoost?: number;
  roughnessOverride?: number;
  scaleMultiplier?: [number, number, number];
  auraHex: number;
  style:
    | 'pharaonic-guard'
    | 'pharaonic-mummy'
    | 'pharaonic-anubis'
    | 'alexandria-hoplite'
    | 'alexandria-raider'
    | 'alexandria-automaton'
    | 'greek-spartan'
    | 'greek-minotaur'
    | 'greek-archer'
    | 'wwi-infantry'
    | 'wwi-raider'
    | 'wwi-patrol';
}

export interface HeroBlueprint {
  modelKey: 'queen' | 'spartan' | 'procedural-scholar' | 'procedural-wwi-hero';
  tintHex?: number;
  metalnessBoost?: number;
  roughnessOverride?: number;
  style: 'pharaonic-queen' | 'alexandria-scholar' | 'greek-champion' | 'wwi-scout';
}

/** Playable hero character configurations matched to each theme. */
export const THEME_HERO_BLUEPRINTS: Record<HeroSkin, HeroBlueprint> = {
  pharaonic: {
    modelKey: 'queen',
    style: 'pharaonic-queen',
  },
  alexandria: {
    modelKey: 'procedural-scholar',
    style: 'alexandria-scholar',
  },
  greek: {
    modelKey: 'spartan',
    tintHex: 0xffd699,
    metalnessBoost: 0.52,
    roughnessOverride: 0.3,
    style: 'greek-champion',
  },
  wwi: {
    modelKey: 'procedural-wwi-hero',
    style: 'wwi-scout',
  },
};

/** Theme-matched AAA guardian roster using retained GLTFs + sculpted articulated 3D characters. */
export const THEME_ENEMY_BLUEPRINTS: Record<
  MazeTheme,
  Record<EnemyVariant, ThemeEnemyBlueprint>
> = {
  pharaonic: {
    minion: {
      modelKey: 'spartan',
      tintHex: 0xffd478,
      metalnessBoost: 0.62,
      roughnessOverride: 0.28,
      auraHex: 0xf4b942,
      style: 'pharaonic-guard',
    },
    warrior: {
      modelKey: 'mummy',
      tintHex: 0xe8dac0,
      auraHex: 0xe66430,
      style: 'pharaonic-mummy',
    },
    mage: {
      modelKey: 'skeleton',
      tintHex: 0x2b2930,
      metalnessBoost: 0.4,
      roughnessOverride: 0.42,
      auraHex: 0x35d4c8,
      style: 'pharaonic-anubis',
    },
  },
  alexandria: {
    minion: {
      modelKey: 'spartan',
      tintHex: 0xd6e2f5,
      metalnessBoost: 0.56,
      roughnessOverride: 0.3,
      auraHex: 0x458ef7,
      style: 'alexandria-hoplite',
    },
    warrior: {
      modelKey: 'procedural-raider',
      auraHex: 0xd95830,
      style: 'alexandria-raider',
    },
    mage: {
      modelKey: 'procedural-automaton',
      auraHex: 0xf5b842,
      style: 'alexandria-automaton',
    },
  },
  greek: {
    minion: {
      modelKey: 'spartan',
      tintHex: 0xffc8a6,
      metalnessBoost: 0.58,
      roughnessOverride: 0.28,
      auraHex: 0xd6362c,
      style: 'greek-spartan',
    },
    warrior: {
      modelKey: 'mummy',
      tintHex: 0x623922,
      roughnessOverride: 0.9,
      scaleMultiplier: [1.26, 1.14, 1.2],
      auraHex: 0xc93b22,
      style: 'greek-minotaur',
    },
    mage: {
      modelKey: 'skeleton',
      tintHex: 0xcbd8e4,
      auraHex: 0x4ca8e8,
      style: 'greek-archer',
    },
  },
  wwi: {
    minion: {
      modelKey: 'procedural-wwi',
      auraHex: 0xb84c35,
      style: 'wwi-infantry',
    },
    warrior: {
      modelKey: 'procedural-wwi',
      auraHex: 0xd97a2c,
      style: 'wwi-raider',
    },
    mage: {
      modelKey: 'procedural-wwi',
      auraHex: 0x8ea652,
      style: 'wwi-patrol',
    },
  },
};

function markOwned(root: THREE.Object3D): void {
  root.userData['owned'] = true;
  root.traverse((obj) => {
    obj.userData['owned'] = true;
  });
}

// ============================================================================
// SHARED PROCEDURAL PBR BUMP MAPS & SCULPTED AAA GEOMETRY HELPERS
// ============================================================================

function createBrushedMetalBump(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, size, size);
    for (let y = 0; y < size; y += 2) {
      const v = 112 + ((y * 37) % 36);
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.fillRect(0, y, size, 1);
    }
    for (let i = 0; i < 48; i++) {
      const x = (i * 53) % size;
      const y = (i * 29) % size;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(220,220,220,0.35)' : 'rgba(50,50,50,0.35)';
      ctx.fillRect(x, y, 16, 1);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function createFabricGrainBump(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, size, size);
    for (let y = 0; y < size; y += 4) {
      for (let x = 0; x < size; x += 4) {
        const v = (x + y) % 8 === 0 ? 152 : 108;
        ctx.fillStyle = `rgb(${v},${v},${v})`;
        ctx.fillRect(x, y, 2, 2);
      }
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  return tex;
}

/**
 * Creates a AAA feathered dark contact-shadow + engraved theme sigil decal beneath a guardian,
 * replacing harsh flat arcade circles.
 */
export function buildGuardianFloorDecal(auraHex: number, theme: MazeTheme): THREE.Mesh {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const cx = size / 2;
    const hex = `#${auraHex.toString(16).padStart(6, '0')}`;

    // Soft dark grounding contact shadow at center
    const shadow = ctx.createRadialGradient(cx, cx, 8, cx, cx, 118);
    shadow.addColorStop(0, 'rgba(0, 0, 0, 0.72)');
    shadow.addColorStop(0.55, 'rgba(0, 0, 0, 0.42)');
    shadow.addColorStop(0.85, 'rgba(0, 0, 0, 0.08)');
    shadow.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = shadow;
    ctx.fillRect(0, 0, size, size);

    // Subtle engraved outer sigil halo
    ctx.save();
    ctx.globalAlpha = theme === 'wwi' ? 0.55 : 0.72;
    ctx.strokeStyle = hex;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(cx, cx, 102, 0, Math.PI * 2);
    ctx.stroke();

    ctx.lineWidth = 2;
    ctx.setLineDash(theme === 'wwi' ? [14, 10] : [8, 6]);
    ctx.beginPath();
    ctx.arc(cx, cx, 91, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // 4 subtle cardinal chevrons
    ctx.fillStyle = hex;
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(cx + Math.cos(a) * 102, cx + Math.sin(a) * 102, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(1.26, 1.26),
    new THREE.MeshBasicMaterial({
      map: tex,
      transparent: true,
      depthWrite: false,
    }),
  );
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = 0.022;
  mesh.userData['owned'] = true;
  return mesh;
}

/** Sculpted sweeping Corinthian / Spartan / Pharaonic helmet horsehair crest. */
function createSweepingCrestGeometry(): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(-0.02, 0);
  shape.quadraticCurveTo(0.16, 0.06, 0.19, 0.2);
  shape.quadraticCurveTo(0.06, 0.28, -0.14, 0.22);
  shape.quadraticCurveTo(-0.26, 0.14, -0.27, -0.08);
  shape.quadraticCurveTo(-0.18, -0.02, -0.1, 0.08);
  shape.quadraticCurveTo(-0.04, 0.05, -0.02, 0);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.045,
    bevelEnabled: true,
    bevelThickness: 0.012,
    bevelSize: 0.01,
    bevelSegments: 3,
  });
  geo.center();
  return geo;
}

/** Beveled double-curved Minoan Labrys battle-axe blade for the Greek Minotaur. */
function createLabrysBladeGeometry(): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(0, 0.05);
  shape.quadraticCurveTo(0.14, 0.11, 0.26, 0.21);
  shape.quadraticCurveTo(0.32, 0, 0.26, -0.21);
  shape.quadraticCurveTo(0.14, -0.11, 0, -0.05);
  shape.quadraticCurveTo(-0.14, -0.11, -0.26, -0.21);
  shape.quadraticCurveTo(-0.32, 0, -0.26, 0.21);
  shape.quadraticCurveTo(-0.14, 0.11, 0, 0.05);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.02,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.008,
    bevelSegments: 2,
  });
  geo.center();
  return geo;
}

/** Curved Damascus steel shamshir / khanjar dagger blade for the Alexandrian Raider. */
function createCurvedDaggerGeometry(): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.lineTo(0.036, 0);
  shape.quadraticCurveTo(0.05, 0.16, 0.015, 0.34);
  shape.quadraticCurveTo(-0.02, 0.2, 0, 0);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.008,
    bevelEnabled: true,
    bevelThickness: 0.004,
    bevelSize: 0.004,
    bevelSegments: 2,
  });
  return geo;
}

/** Organic curved bull horn using a smooth 3D CatmullRomCurve3 spline. */
function createMinotaurHorn(side: -1 | 1, ivoryMat: THREE.Material): THREE.Mesh {
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(side * 0.12, 0, 0),
    new THREE.Vector3(side * 0.28, 0.04, 0.04),
    new THREE.Vector3(side * 0.36, 0.16, 0.12),
    new THREE.Vector3(side * 0.28, 0.32, 0.16),
  ]);
  const tubeGeo = new THREE.TubeGeometry(curve, 18, 0.042, 8, false);
  // Taper radius smoothly from thick horn base to sharp pointed tip.
  const pos = tubeGeo.attributes['position'];
  const radialSegs = 9;
  for (let i = 0; i <= 18; i++) {
    const t = i / 18;
    const center = curve.getPoint(t);
    const taper = 1 - t * 0.88;
    for (let j = 0; j < radialSegs; j++) {
      const idx = i * radialSegs + j;
      if (idx >= pos.count) continue;
      pos.setXYZ(
        idx,
        center.x + (pos.getX(idx) - center.x) * taper,
        center.y + (pos.getY(idx) - center.y) * taper,
        center.z + (pos.getZ(idx) - center.z) * taper,
      );
    }
  }
  tubeGeo.computeVertexNormals();
  const horn = new THREE.Mesh(tubeGeo, ivoryMat);
  horn.castShadow = true;
  return horn;
}

/** Smooth LatheGeometry flared WWI steel helmet (German Stahlhelm or British Brodie). */
function createWwiHelmetGeometry(kind: 'stahlhelm' | 'brodie' | 'raider'): THREE.LatheGeometry {
  let pts: THREE.Vector2[];
  if (kind === 'brodie') {
    pts = [
      new THREE.Vector2(0.0, 0.12),
      new THREE.Vector2(0.09, 0.11),
      new THREE.Vector2(0.14, 0.075),
      new THREE.Vector2(0.155, 0.025),
      new THREE.Vector2(0.24, 0.008),
      new THREE.Vector2(0.245, -0.004),
      new THREE.Vector2(0.15, 0.015),
    ];
  } else if (kind === 'stahlhelm') {
    pts = [
      new THREE.Vector2(0.0, 0.14),
      new THREE.Vector2(0.1, 0.13),
      new THREE.Vector2(0.15, 0.085),
      new THREE.Vector2(0.158, 0.02),
      new THREE.Vector2(0.185, -0.035),
      new THREE.Vector2(0.178, -0.042),
      new THREE.Vector2(0.148, 0.01),
    ];
  } else {
    pts = [
      new THREE.Vector2(0.0, 0.135),
      new THREE.Vector2(0.105, 0.12),
      new THREE.Vector2(0.155, 0.07),
      new THREE.Vector2(0.172, 0.005),
      new THREE.Vector2(0.19, -0.02),
      new THREE.Vector2(0.15, 0.005),
    ];
  }
  const geo = new THREE.LatheGeometry(pts, 20);
  geo.computeVertexNormals();
  return geo;
}

// ============================================================================
// 1. THEME-MATCHED GEMS / COLLECTIBLES
// ============================================================================

function createCompassDialTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const cx = size / 2;
    const bg = ctx.createRadialGradient(cx, cx, 10, cx, cx, cx);
    bg.addColorStop(0, '#f8edd2');
    bg.addColorStop(0.75, '#e2cfa0');
    bg.addColorStop(1, '#a98d58');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, size, size);

    ctx.strokeStyle = '#3b2b18';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(cx, cx, 114, 0, Math.PI * 2);
    ctx.stroke();

    for (let i = 0; i < 36; i++) {
      const a = (i / 36) * Math.PI * 2;
      const inner = i % 3 === 0 ? 96 : 104;
      ctx.lineWidth = i % 9 === 0 ? 3.5 : 1.8;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * inner, cx + Math.sin(a) * inner);
      ctx.lineTo(cx + Math.cos(a) * 112, cx + Math.sin(a) * 112);
      ctx.stroke();
    }

    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 - Math.PI / 2;
      const len = i % 2 === 0 ? 78 : 54;
      ctx.fillStyle = i % 2 === 0 ? '#5c4324' : '#8a6b3e';
      ctx.beginPath();
      ctx.moveTo(cx, cx);
      ctx.lineTo(cx + Math.cos(a - 0.16) * 18, cx + Math.sin(a - 0.16) * 18);
      ctx.lineTo(cx + Math.cos(a) * len, cx + Math.sin(a) * len);
      ctx.lineTo(cx + Math.cos(a + 0.16) * 18, cx + Math.sin(a + 0.16) * 18);
      ctx.closePath();
      ctx.fill();
    }

    ctx.fillStyle = '#24180c';
    ctx.font = 'bold 28px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('N', cx, 38);
    ctx.fillText('S', cx, size - 38);
    ctx.fillText('E', size - 36, cx + 2);
    ctx.fillText('W', 36, cx + 2);

    ctx.save();
    ctx.translate(cx, cx);
    ctx.rotate(-0.55);
    ctx.fillStyle = '#d98824';
    ctx.beginPath();
    ctx.moveTo(0, -74);
    ctx.lineTo(11, 0);
    ctx.lineTo(-11, 0);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#2a2a26';
    ctx.beginPath();
    ctx.moveTo(0, 70);
    ctx.lineTo(10, 0);
    ctx.lineTo(-10, 0);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#e5be66';
    ctx.beginPath();
    ctx.arc(0, 0, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createGreekKeyPlinthTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#ddd3bd';
    ctx.fillRect(0, 0, size, size);
    ctx.fillStyle = '#b49a6c';
    ctx.fillRect(0, 0, size, 16);
    ctx.fillRect(0, size - 16, size, 16);
    ctx.strokeStyle = '#6f5934';
    ctx.lineWidth = 4;
    for (let x = 8; x < size - 8; x += 28) {
      ctx.strokeRect(x, 34, 18, 60);
      ctx.strokeRect(x + 6, 46, 8, 36);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function buildThemeGem(
  theme: MazeTheme,
  palette: ThemePalette3D,
  glowTex: THREE.CanvasTexture,
  sharedGemGeo: THREE.BufferGeometry,
  sharedGemRingGeo: THREE.BufferGeometry,
): ThemeGemBuild {
  const group = new THREE.Group();
  const crystalGroup = new THREE.Group();

  const goldMat = new THREE.MeshStandardMaterial({
    color: palette.accentGold,
    roughness: 0.24,
    metalness: 0.9,
    envMapIntensity: 1.8,
  });

  let glowColor = 0x3ef2ff;
  let orbitRing: THREE.Object3D;

  if (theme === 'pharaonic') {
    glowColor = 0x38f0e4;

    const turquoiseMat = new THREE.MeshPhysicalMaterial({
      color: 0x16b8c4,
      emissive: 0x064c56,
      emissiveIntensity: 0.65,
      roughness: 0.1,
      metalness: 0.22,
      clearcoat: 1.0,
      clearcoatRoughness: 0.05,
      iridescence: 0.65,
    });
    const lapisMat = new THREE.MeshPhysicalMaterial({
      color: 0x1d4db8,
      emissive: 0x0a1e5c,
      emissiveIntensity: 0.55,
      roughness: 0.14,
      metalness: 0.25,
      clearcoat: 1.0,
    });

    const scarabBody = new THREE.Group();
    scarabBody.rotation.x = 0.68;

    const shell = new THREE.Mesh(new THREE.SphereGeometry(0.24, 18, 14), turquoiseMat);
    shell.scale.set(0.84, 1.18, 0.52);
    shell.castShadow = true;
    scarabBody.add(shell);

    const thorax = new THREE.Mesh(new THREE.SphereGeometry(0.18, 16, 12), lapisMat);
    thorax.scale.set(0.95, 0.62, 0.6);
    thorax.position.set(0, 0.17, 0.04);
    scarabBody.add(thorax);

    const seam = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.34, 0.14), goldMat);
    seam.position.set(0, -0.05, 0.06);
    scarabBody.add(seam);

    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.022, 8, 22), goldMat);
    collar.scale.set(1.0, 0.58, 1.0);
    collar.position.set(0, 0.11, 0.06);
    scarabBody.add(collar);

    const frame = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.024, 8, 26), goldMat);
    frame.scale.set(0.86, 1.18, 1.0);
    scarabBody.add(frame);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.085, 12, 10), lapisMat);
    head.position.set(0, 0.28, 0.02);
    scarabBody.add(head);

    for (const sx of [-1, 1]) {
      const horn = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.09, 6), goldMat);
      horn.position.set(sx * 0.05, 0.35, 0.03);
      horn.rotation.z = -sx * 0.35;
      scarabBody.add(horn);

      for (let legIdx = 0; legIdx < 3; legIdx++) {
        const yOff = 0.14 - legIdx * 0.14;
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.012, 0.2, 6), goldMat);
        leg.position.set(sx * 0.25, yOff, -0.01);
        leg.rotation.z = sx * (0.95 - legIdx * 0.35);
        scarabBody.add(leg);
      }
    }

    crystalGroup.add(scarabBody);

    orbitRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.36, 0.013, 6, 32),
      new THREE.MeshStandardMaterial({
        color: 0xf4c45d,
        emissive: 0xd99b2a,
        emissiveIntensity: 0.4,
        roughness: 0.25,
        metalness: 0.9,
        transparent: true,
        opacity: 0.78,
      }),
    );
    orbitRing.rotation.x = Math.PI / 2.6;
  } else if (theme === 'greek') {
    glowColor = 0x52ff9b;

    const emeraldMat = new THREE.MeshPhysicalMaterial({
      color: 0x18cc62,
      emissive: 0x075c2b,
      emissiveIntensity: 0.72,
      roughness: 0.07,
      metalness: 0.12,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
      iridescence: 0.45,
      ior: 2.0,
      flatShading: true,
    });

    const prismShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.3, 6), emeraldMat);
    prismShaft.position.y = 0.12;
    prismShaft.castShadow = true;
    const topCap = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.14, 6), emeraldMat);
    topCap.position.y = 0.34;
    const botCap = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.12, 6), emeraldMat);
    botCap.rotation.x = Math.PI;
    botCap.position.y = -0.09;
    crystalGroup.add(prismShaft, topCap, botCap);

    const plinthTex = createGreekKeyPlinthTexture();
    const marbleMat = new THREE.MeshStandardMaterial({
      map: plinthTex,
      roughness: 0.72,
      metalness: 0.06,
    });
    const plinthBase = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.12, 0.38), marbleMat);
    plinthBase.position.y = -0.24;
    plinthBase.castShadow = true;
    const plinthLip = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.04, 0.42), goldMat);
    plinthLip.position.y = -0.17;
    crystalGroup.add(plinthBase, plinthLip);

    orbitRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.32, 0.012, 6, 32),
      new THREE.MeshStandardMaterial({
        color: 0xe8d080,
        emissive: 0x62d988,
        emissiveIntensity: 0.35,
        roughness: 0.28,
        metalness: 0.85,
        transparent: true,
        opacity: 0.68,
      }),
    );
    orbitRing.rotation.x = Math.PI / 2.2;
    orbitRing.position.y = 0.12;
  } else if (theme === 'wwi') {
    glowColor = 0xffc864;

    const brassMat = new THREE.MeshStandardMaterial({
      color: 0xc99c4a,
      roughness: 0.26,
      metalness: 0.9,
      envMapIntensity: 1.7,
    });
    const darkBrassMat = new THREE.MeshStandardMaterial({
      color: 0x6e5224,
      roughness: 0.4,
      metalness: 0.84,
    });

    const compassHolder = new THREE.Group();
    compassHolder.rotation.x = 0.92;

    const casing = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.08, 28), brassMat);
    casing.rotation.x = Math.PI / 2;
    casing.castShadow = true;
    compassHolder.add(casing);

    for (const sz of [-0.04, 0.04]) {
      const bezel = new THREE.Mesh(new THREE.TorusGeometry(0.25, 0.025, 8, 28), brassMat);
      bezel.position.z = sz;
      compassHolder.add(bezel);
    }

    const dialTex = createCompassDialTexture();
    const dialMat = new THREE.MeshStandardMaterial({
      map: dialTex,
      emissive: 0x4a3a1c,
      emissiveIntensity: 0.38,
      roughness: 0.45,
      metalness: 0.12,
    });
    const frontDial = new THREE.Mesh(new THREE.CircleGeometry(0.23, 24), dialMat);
    frontDial.position.z = 0.044;
    const backDial = new THREE.Mesh(new THREE.CircleGeometry(0.23, 24), dialMat);
    backDial.rotation.y = Math.PI;
    backDial.position.z = -0.044;
    compassHolder.add(frontDial, backDial);

    const glass = new THREE.Mesh(
      new THREE.CircleGeometry(0.235, 24),
      new THREE.MeshPhysicalMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.24,
        roughness: 0.05,
        clearcoat: 1.0,
      }),
    );
    glass.position.z = 0.052;
    compassHolder.add(glass);

    const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.042, 0.06, 10), darkBrassMat);
    crown.position.y = 0.285;
    const bailRing = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.018, 8, 20), brassMat);
    bailRing.position.y = 0.36;
    compassHolder.add(crown, bailRing);

    crystalGroup.add(compassHolder);

    orbitRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.36, 0.008, 6, 32),
      new THREE.MeshStandardMaterial({
        color: 0xe6bc62,
        emissive: 0xb88628,
        emissiveIntensity: 0.32,
        roughness: 0.3,
        metalness: 0.85,
        transparent: true,
        opacity: 0.55,
      }),
    );
    orbitRing.rotation.x = Math.PI / 2.2;
  } else {
    glowColor = 0x6ba6ff;
    const sapphireMat = new THREE.MeshPhysicalMaterial({
      color: 0x246ef5,
      emissive: 0x0c2c82,
      emissiveIntensity: 0.72,
      roughness: 0.06,
      metalness: 0.16,
      clearcoat: 1.0,
      clearcoatRoughness: 0.03,
      iridescence: 0.65,
      ior: 2.1,
      flatShading: true,
    });
    const crystal = new THREE.Mesh(sharedGemGeo, sapphireMat);
    crystal.scale.set(1.08, 1.32, 0.92);
    crystal.castShadow = true;
    crystalGroup.add(crystal);

    const bezel = new THREE.Mesh(sharedGemRingGeo, goldMat);
    bezel.rotation.x = Math.PI / 2;
    bezel.position.y = 0.07;
    bezel.castShadow = true;
    crystalGroup.add(bezel);

    const prongGeo = new THREE.CylinderGeometry(0.015, 0.02, 0.25, 6);
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
      const prong = new THREE.Mesh(prongGeo, goldMat);
      prong.position.set(Math.cos(a) * 0.22, 0.11, Math.sin(a) * 0.22);
      prong.rotation.z = Math.cos(a) * 0.28;
      prong.rotation.x = -Math.sin(a) * 0.28;
      crystalGroup.add(prong);
    }

    const ringGroup = new THREE.Group();
    const ringMat = new THREE.MeshStandardMaterial({
      color: palette.accentGold,
      emissive: palette.accentGold,
      emissiveIntensity: 0.38,
      roughness: 0.25,
      metalness: 0.88,
      transparent: true,
      opacity: 0.78,
    });
    const r1 = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.011, 6, 32), ringMat);
    r1.rotation.x = Math.PI / 2.5;
    const r2 = new THREE.Mesh(new THREE.TorusGeometry(0.31, 0.009, 6, 28), ringMat);
    r2.rotation.y = Math.PI / 3;
    r2.rotation.x = -Math.PI / 3;
    ringGroup.add(r1, r2);
    orbitRing = ringGroup;
  }

  const halo = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: glowTex,
      color: glowColor,
      transparent: true,
      opacity: theme === 'wwi' ? 0.36 : 0.52,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  halo.scale.set(0.84, 0.84, 1);

  markOwned(crystalGroup);
  markOwned(orbitRing);
  halo.userData['owned'] = true;

  group.add(crystalGroup, orbitRing, halo);
  return { group, crystal: crystalGroup, ring: orbitRing, halo };
}

// ============================================================================
// 2. THEME-MATCHED HOLES / WELLS
// ============================================================================

function createWellStoneTexture(theme: MazeTheme): THREE.CanvasTexture {
  const width = 256;
  const height = 128;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const colors: Record<MazeTheme, { mortar: string; stone: string; alt: string }> = {
      pharaonic: { mortar: '#3a2814', stone: '#c2985c', alt: '#b1874d' },
      alexandria: { mortar: '#3a3225', stone: '#bda984', alt: '#ab9773' },
      greek: { mortar: '#4c4940', stone: '#d6d1c3', alt: '#c4bfb0' },
      wwi: { mortar: '#1e1c1a', stone: '#6b6a66', alt: '#585753' },
    };
    const c = colors[theme];
    ctx.fillStyle = c.mortar;
    ctx.fillRect(0, 0, width, height);

    const rows = 3;
    const cols = 8;
    const rw = width / cols;
    const rh = height / rows;
    for (let r = 0; r < rows; r++) {
      const offset = (r % 2) * (rw / 2);
      for (let col = -1; col <= cols; col++) {
        const x = col * rw + offset + 2;
        const y = r * rh + 2;
        ctx.fillStyle = (r + col) % 2 === 0 ? c.stone : c.alt;
        ctx.fillRect(x, y, rw - 4, rh - 4);

        if (theme === 'pharaonic' && r === 1) {
          const cx = x + (rw - 4) / 2;
          const cy = y + (rh - 4) / 2 + 4;
          ctx.fillStyle = '#4e7569';
          ctx.beginPath();
          ctx.moveTo(cx, cy - 14);
          ctx.lineTo(cx - 8, cy + 6);
          ctx.lineTo(cx + 8, cy + 6);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = '#6f4e22';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(cx, cy + 8);
          ctx.lineTo(cx - 10, cy - 8);
          ctx.moveTo(cx, cy + 8);
          ctx.lineTo(cx + 10, cy - 8);
          ctx.stroke();
        }
      }
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  return tex;
}

function createWellWaterTextures(theme: MazeTheme): {
  colorTex: THREE.CanvasTexture;
  bumpTex: THREE.CanvasTexture;
} {
  const size = 256;
  const cCanvas = document.createElement('canvas');
  cCanvas.width = size;
  cCanvas.height = size;
  const cCtx = cCanvas.getContext('2d');
  if (cCtx) {
    const cx = size / 2;
    const grad = cCtx.createRadialGradient(cx, cx, 8, cx, cx, cx);
    if (theme === 'wwi') {
      grad.addColorStop(0, '#140f08');
      grad.addColorStop(0.55, '#2b2013');
      grad.addColorStop(0.88, '#463420');
      grad.addColorStop(1, '#1e160d');
    } else if (theme === 'greek') {
      grad.addColorStop(0, '#041218');
      grad.addColorStop(0.55, '#0d3646');
      grad.addColorStop(0.88, '#1d5b6e');
      grad.addColorStop(1, '#082028');
    } else if (theme === 'alexandria') {
      grad.addColorStop(0, '#030c14');
      grad.addColorStop(0.55, '#0b2b3d');
      grad.addColorStop(0.88, '#194960');
      grad.addColorStop(1, '#071822');
    } else {
      grad.addColorStop(0, '#020809');
      grad.addColorStop(0.55, '#071c20');
      grad.addColorStop(0.88, '#12383e');
      grad.addColorStop(1, '#061315');
    }
    cCtx.fillStyle = grad;
    cCtx.fillRect(0, 0, size, size);

    cCtx.strokeStyle = theme === 'wwi' ? 'rgba(186, 152, 108, 0.16)' : 'rgba(155, 232, 238, 0.16)';
    for (const r of [24, 48, 74, 98]) {
      cCtx.lineWidth = 2;
      cCtx.beginPath();
      cCtx.arc(cx, cx, r, 0, Math.PI * 2);
      cCtx.stroke();
    }
  }

  const bCanvas = document.createElement('canvas');
  bCanvas.width = size;
  bCanvas.height = size;
  const bCtx = bCanvas.getContext('2d');
  if (bCtx) {
    const img = bCtx.createImageData(size, size);
    const d = img.data;
    const cx = size / 2;
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const dist = Math.hypot(x - cx, y - cx);
        const angle = Math.atan2(y - cx, x - cx);
        const wave = Math.sin(dist * 0.34 + Math.sin(angle * 3) * 0.7) * 0.5 + 0.5;
        const v = Math.round(wave * 255);
        const idx = (y * size + x) * 4;
        d[idx] = v;
        d[idx + 1] = v;
        d[idx + 2] = v;
        d[idx + 3] = 255;
      }
    }
    bCtx.putImageData(img, 0, 0);
  }

  const colorTex = new THREE.CanvasTexture(cCanvas);
  colorTex.colorSpace = THREE.SRGBColorSpace;
  const bumpTex = new THREE.CanvasTexture(bCanvas);
  return { colorTex, bumpTex };
}

export function buildThemeWell(
  theme: MazeTheme,
  pos: Position,
  palette: ThemePalette3D,
  stoneBump: THREE.CanvasTexture | null,
): ThemeWellBuild {
  const w = gridToWorld(pos);
  const group = new THREE.Group();
  group.position.set(w.x, 0, w.z);

  const masonryTex = createWellStoneTexture(theme);
  const stoneMat = new THREE.MeshStandardMaterial({
    map: masonryTex,
    ...(stoneBump ? { bumpMap: stoneBump, bumpScale: 0.06 } : {}),
    roughness: theme === 'greek' ? 0.74 : 0.9,
    metalness: 0.04,
  });
  const copingColor: Record<MazeTheme, number> = {
    pharaonic: 0xc9a36a,
    alexandria: 0xbda984,
    greek: 0xd8d3c6,
    wwi: 0x6a6965,
  };
  const copingMat = new THREE.MeshStandardMaterial({
    color: copingColor[theme],
    ...(stoneBump ? { bumpMap: stoneBump, bumpScale: 0.05 } : {}),
    roughness: theme === 'greek' ? 0.7 : 0.88,
    metalness: 0.04,
  });
  const innerShaftMat = new THREE.MeshStandardMaterial({
    color: theme === 'wwi' ? 0x1d1b18 : 0x26211b,
    roughness: 0.96,
    side: THREE.BackSide,
  });
  const woodMat = new THREE.MeshStandardMaterial({
    color: theme === 'wwi' ? 0x3b2c1d : theme === 'greek' ? 0x5c3e22 : 0x4b3119,
    roughness: 0.86,
    metalness: 0.05,
  });
  const ironMat = new THREE.MeshStandardMaterial({
    color: theme === 'wwi' ? 0x767c80 : 0x2e2c2a,
    roughness: theme === 'wwi' ? 0.36 : 0.48,
    metalness: 0.85,
  });
  const ropeMat = new THREE.MeshStandardMaterial({
    color: 0x947a50,
    roughness: 0.95,
  });

  const outerWall = new THREE.Mesh(
    new THREE.CylinderGeometry(0.58, 0.65, 0.48, 16, 1, true),
    stoneMat,
  );
  outerWall.position.y = 0.24;
  outerWall.castShadow = true;
  outerWall.receiveShadow = true;
  group.add(outerWall);

  const innerShaft = new THREE.Mesh(
    new THREE.CylinderGeometry(0.52, 0.52, 0.48, 16, 1, true),
    innerShaftMat,
  );
  innerShaft.position.y = 0.24;
  innerShaft.receiveShadow = true;
  group.add(innerShaft);

  const copingGeo = new THREE.BoxGeometry(0.28, 0.11, 0.18);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const block = new THREE.Mesh(copingGeo, copingMat);
    const jitter = ((i * 7) % 3) * 0.007;
    block.position.set(Math.cos(a) * 0.56, 0.49 + jitter, Math.sin(a) * 0.56);
    block.rotation.y = -a + Math.PI / 2;
    block.castShadow = true;
    block.receiveShadow = true;
    group.add(block);
  }

  const footGeo = new THREE.BoxGeometry(0.24, 0.07, 0.16);
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 + 0.15;
    const foot = new THREE.Mesh(footGeo, copingMat);
    foot.position.set(Math.cos(a) * 0.66, 0.035, Math.sin(a) * 0.66);
    foot.rotation.y = -a + Math.PI / 2;
    foot.receiveShadow = true;
    group.add(foot);
  }

  if (theme === 'wwi') {
    const mudPuddle = new THREE.Mesh(
      new THREE.CircleGeometry(0.88, 20),
      new THREE.MeshPhysicalMaterial({
        color: 0x3d2e1e,
        roughness: 0.16,
        metalness: 0.15,
        clearcoat: 0.9,
        clearcoatRoughness: 0.12,
      }),
    );
    mudPuddle.rotation.x = -Math.PI / 2;
    mudPuddle.position.y = 0.012;
    mudPuddle.receiveShadow = true;
    group.add(mudPuddle);

    const sparePail = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.095, 0.21, 12), ironMat);
    sparePail.position.set(0.62, 0.11, 0.56);
    sparePail.castShadow = true;
    group.add(sparePail);
  } else if (theme === 'alexandria' || theme === 'greek') {
    const mossMat = new THREE.MeshStandardMaterial({ color: 0x3b592c, roughness: 0.92 });
    const tuftGeo = new THREE.ConeGeometry(0.06, 0.14, 5);
    for (const [tx, tz] of [
      [-0.64, 0.34],
      [0.62, -0.32],
      [-0.44, -0.58],
      [0.36, 0.62],
    ]) {
      const tuft = new THREE.Mesh(tuftGeo, mossMat);
      tuft.position.set(tx, 0.07, tz);
      group.add(tuft);
    }

    if (theme === 'alexandria') {
      for (let i = 0; i < 3; i++) {
        const coil = new THREE.Mesh(
          new THREE.TorusGeometry(0.16 - i * 0.036, 0.018, 6, 16),
          ropeMat,
        );
        coil.rotation.x = Math.PI / 2;
        coil.position.set(0.62, 0.025 + i * 0.016, 0.52);
        group.add(coil);
      }
    }
  }

  const { colorTex, bumpTex } = createWellWaterTextures(theme);
  const waterDisk = new THREE.Mesh(
    new THREE.CircleGeometry(0.53, 24),
    new THREE.MeshPhysicalMaterial({
      map: colorTex,
      bumpMap: bumpTex,
      bumpScale: 0.035,
      color: theme === 'wwi' ? 0x5c4730 : theme === 'greek' ? 0x2a768a : 0x1c4a52,
      emissive: theme === 'wwi' ? 0x1e150c : palette.wellGlow,
      emissiveIntensity: theme === 'wwi' ? 0.02 : 0.06,
      roughness: theme === 'wwi' ? 0.14 : 0.07,
      metalness: 0.22,
      clearcoat: 1.0,
      clearcoatRoughness: 0.05,
    }),
  );
  waterDisk.rotation.x = -Math.PI / 2;
  waterDisk.position.y = 0.16;
  waterDisk.receiveShadow = true;
  group.add(waterDisk);

  const postGeo = new THREE.BoxGeometry(0.1, 1.02, 0.1);
  const collarGeo = new THREE.BoxGeometry(0.12, 0.06, 0.12);
  for (const sx of [-0.55, 0.55]) {
    const post = new THREE.Mesh(postGeo, woodMat);
    post.position.set(sx, 0.88, 0);
    post.castShadow = true;
    post.receiveShadow = true;
    group.add(post);

    const collar = new THREE.Mesh(collarGeo, ironMat);
    collar.position.set(sx, 0.56, 0);
    group.add(collar);

    if (theme === 'greek') {
      const cap = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.06, 0.15), copingMat);
      cap.position.set(sx, 1.4, 0);
      group.add(cap);
    } else if (theme === 'wwi') {
      const brace = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.92, 0.06), woodMat);
      brace.position.set(sx + Math.sign(sx) * 0.18, 0.48, 0);
      brace.rotation.z = Math.sign(sx) * 0.36;
      brace.castShadow = true;
      group.add(brace);
    }
  }

  const axle = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 1.26, 10), woodMat);
  axle.rotation.z = Math.PI / 2;
  axle.position.set(0, 1.32, 0);
  axle.castShadow = true;
  group.add(axle);

  if (theme === 'wwi') {
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.24, 0.03), ironMat);
    arm.position.set(0.67, 1.22, 0);
    const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.14, 8), woodMat);
    grip.rotation.z = Math.PI / 2;
    grip.position.set(0.75, 1.11, 0);
    group.add(arm, grip);
  }

  const coilGeo = new THREE.TorusGeometry(0.075, 0.02, 6, 14);
  for (let i = -3; i <= 3; i++) {
    const coil = new THREE.Mesh(coilGeo, ropeMat);
    coil.rotation.y = Math.PI / 2;
    coil.position.set(i * 0.036, 1.32, 0);
    group.add(coil);
  }

  const dropRope = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.56, 6), ropeMat);
  dropRope.position.set(0.08, 1.02, 0.04);
  group.add(dropRope);

  const bucketMat = theme === 'wwi' ? ironMat : woodMat;
  const bucket = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.085, 0.21, 12), bucketMat);
  bucket.position.set(0.08, 0.64, 0.04);
  bucket.castShadow = true;
  group.add(bucket);

  const hoop = new THREE.Mesh(new THREE.TorusGeometry(0.106, 0.01, 6, 14), ironMat);
  hoop.rotation.x = Math.PI / 2;
  hoop.position.set(0.08, 0.7, 0.04);
  group.add(hoop);

  markOwned(group);
  return { group, waterMesh: waterDisk };
}

// ============================================================================
// 3. THEME-MATCHED TELEPORTS / LOOPHOLES
// ============================================================================

function createLoopholeSealTexture(theme: MazeTheme, palette: ThemePalette3D): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const cx = size / 2;
    const accent = `#${palette.portalCyan.toString(16).padStart(6, '0')}`;
    const gold = `#${palette.accentGold.toString(16).padStart(6, '0')}`;

    if (theme === 'wwi') {
      const shaft = ctx.createRadialGradient(cx, cx, 12, cx, cx, cx);
      shaft.addColorStop(0, '#040504');
      shaft.addColorStop(0.58, '#0c100c');
      shaft.addColorStop(0.76, '#2a2c29');
      shaft.addColorStop(0.92, '#494c47');
      shaft.addColorStop(1, '#222421');
      ctx.fillStyle = shaft;
      ctx.fillRect(0, 0, size, size);

      ctx.fillStyle = '#3f423c';
      ctx.fillRect(cx - 32, cx - 55, 6, 110);
      ctx.fillRect(cx + 26, cx - 55, 6, 110);
      for (let y = -40; y <= 40; y += 22) {
        ctx.fillRect(cx - 28, cx + y, 56, 5);
      }

      ctx.strokeStyle = '#70746c';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(cx, cx, 102, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#9aa094';
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * Math.PI * 2;
        ctx.beginPath();
        ctx.arc(cx + Math.cos(a) * 102, cx + Math.sin(a) * 102, 4, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (theme === 'pharaonic') {
      const bg = ctx.createRadialGradient(cx, cx, 10, cx, cx, cx);
      bg.addColorStop(0, '#0c2b30');
      bg.addColorStop(0.6, '#1b1610');
      bg.addColorStop(1, '#0d0906');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, size, size);

      ctx.strokeStyle = gold;
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(cx, cx, 110, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = accent;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(cx, cx, 86, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = gold;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(cx - 64, cx);
      ctx.quadraticCurveTo(cx, cx - 44, cx + 64, cx);
      ctx.quadraticCurveTo(cx, cx + 44, cx - 64, cx);
      ctx.stroke();
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.arc(cx, cx, 18, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#071418';
      ctx.beginPath();
      ctx.arc(cx, cx, 8, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = gold;
      ctx.lineWidth = 2.5;
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a) * 90, cx + Math.sin(a) * 90);
        ctx.lineTo(cx + Math.cos(a) * 105, cx + Math.sin(a) * 105);
        ctx.stroke();
      }
    } else if (theme === 'alexandria') {
      const bg = ctx.createRadialGradient(cx, cx, 8, cx, cx, cx);
      bg.addColorStop(0, '#0a2048');
      bg.addColorStop(0.65, '#111a2c');
      bg.addColorStop(1, '#090c14');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, size, size);

      ctx.strokeStyle = gold;
      ctx.lineWidth = 5;
      for (const r of [112, 92, 54]) {
        ctx.beginPath();
        ctx.arc(cx, cx, r, 0, Math.PI * 2);
        ctx.stroke();
      }

      ctx.lineWidth = 2;
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a) * 54, cx + Math.sin(a) * 54);
        ctx.lineTo(cx + Math.cos(a) * 112, cx + Math.sin(a) * 112);
        ctx.stroke();
      }

      ctx.fillStyle = accent;
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(cx, cx);
        ctx.lineTo(cx + Math.cos(a - 0.14) * 16, cx + Math.sin(a - 0.14) * 16);
        ctx.lineTo(cx + Math.cos(a) * 48, cx + Math.sin(a) * 48);
        ctx.lineTo(cx + Math.cos(a + 0.14) * 16, cx + Math.sin(a + 0.14) * 16);
        ctx.closePath();
        ctx.fill();
      }
    } else {
      const bg = ctx.createRadialGradient(cx, cx, 10, cx, cx, cx);
      bg.addColorStop(0, '#103c4e');
      bg.addColorStop(0.55, '#2b3236');
      bg.addColorStop(0.85, '#c9c2b2');
      bg.addColorStop(1, '#7a7468');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, size, size);

      ctx.strokeStyle = '#5c4b2c';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(cx, cx, 108, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = gold;
      ctx.setLineDash([12, 8]);
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(cx, cx, 94, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.strokeStyle = accent;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(cx, cx, 52, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function buildThemeLoophole(
  theme: MazeTheme,
  pos: Position,
  palette: ThemePalette3D,
  glowTex: THREE.CanvasTexture,
): ThemeLoopholeBuild {
  const w = gridToWorld(pos);
  const group = new THREE.Group();
  group.position.set(w.x, 0, w.z);
  const animatedRings: THREE.Object3D[] = [];

  const sealTex = createLoopholeSealTexture(theme, palette);
  const sealDisk = new THREE.Mesh(
    new THREE.CircleGeometry(0.68, 28),
    new THREE.MeshStandardMaterial({
      map: sealTex,
      roughness: theme === 'wwi' ? 0.65 : 0.4,
      metalness: theme === 'wwi' ? 0.45 : 0.55,
      emissive: theme === 'wwi' ? 0x1e2c18 : palette.portalCyan,
      emissiveIntensity: theme === 'wwi' ? 0.14 : 0.22,
    }),
  );
  sealDisk.rotation.x = -Math.PI / 2;
  sealDisk.position.y = 0.032;
  sealDisk.receiveShadow = true;
  group.add(sealDisk);

  const corners: [number, number][] = [
    [-0.66, -0.66],
    [0.66, -0.66],
    [-0.66, 0.66],
    [0.66, 0.66],
  ];

  if (theme === 'wwi') {
    const ironMat = new THREE.MeshStandardMaterial({
      color: 0x4b4f4a,
      roughness: 0.48,
      metalness: 0.78,
    });
    const hatchRim = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.06, 8, 28), ironMat);
    hatchRim.rotation.x = Math.PI / 2;
    hatchRim.position.y = 0.05;
    hatchRim.castShadow = true;
    group.add(hatchRim);

    const bagMat = new THREE.MeshStandardMaterial({ color: 0x877758, roughness: 0.96 });
    const bagGeo = new THREE.BoxGeometry(0.32, 0.13, 0.18);
    for (const [cx, cz] of corners) {
      const a = Math.atan2(cz, cx);
      for (let stack = 0; stack < 2; stack++) {
        const bag = new THREE.Mesh(bagGeo, bagMat);
        bag.position.set(cx, 0.065 + stack * 0.11, cz);
        bag.rotation.y = -a + Math.PI / 4 + stack * 0.14;
        bag.castShadow = true;
        bag.receiveShadow = true;
        group.add(bag);
      }
    }

    const woodMat = new THREE.MeshStandardMaterial({ color: 0x3b2a19, roughness: 0.9 });
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.045, 0.72, 6), woodMat);
    post.position.set(-0.68, 0.36, -0.68);
    post.castShadow = true;
    group.add(post);

    const lanternBody = new THREE.Mesh(
      new THREE.CylinderGeometry(0.07, 0.08, 0.16, 8),
      new THREE.MeshBasicMaterial({ color: 0x7effa2 }),
    );
    lanternBody.position.set(-0.68, 0.78, -0.68);
    group.add(lanternBody);

    const halo = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: glowTex,
        color: 0x58e898,
        transparent: true,
        opacity: 0.65,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    halo.position.set(-0.68, 0.78, -0.68);
    halo.scale.set(0.65, 0.65, 1);
    group.add(halo);

    const tacticalRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.5, 0.02, 6, 28),
      new THREE.MeshBasicMaterial({
        color: 0x62e896,
        transparent: true,
        opacity: 0.62,
      }),
    );
    tacticalRing.rotation.x = Math.PI / 2;
    tacticalRing.position.y = 0.055;
    animatedRings.push(tacticalRing);
    group.add(tacticalRing);
  } else if (theme === 'pharaonic') {
    const stoneMat = new THREE.MeshStandardMaterial({ color: 0xb99156, roughness: 0.85 });
    const goldMat = new THREE.MeshStandardMaterial({
      color: 0xf4c45d,
      roughness: 0.28,
      metalness: 0.86,
    });

    for (const [cx, cz] of corners) {
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.09, 0.56, 4), stoneMat);
      shaft.position.set(cx, 0.28, cz);
      shaft.rotation.y = Math.PI / 4;
      shaft.castShadow = true;
      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.058, 0.14, 4), goldMat);
      tip.position.set(cx, 0.63, cz);
      tip.rotation.y = Math.PI / 4;
      group.add(shaft, tip);
    }

    const outer = new THREE.Mesh(
      new THREE.TorusGeometry(0.66, 0.04, 8, 32),
      new THREE.MeshStandardMaterial({
        color: 0xf4c45d,
        emissive: 0xb88628,
        emissiveIntensity: 0.5,
        roughness: 0.3,
        metalness: 0.85,
      }),
    );
    outer.rotation.x = Math.PI / 2;
    outer.position.y = 0.048;

    const inner = new THREE.Mesh(
      new THREE.TorusGeometry(0.44, 0.028, 8, 24),
      new THREE.MeshBasicMaterial({ color: 0x45f2e6, transparent: true, opacity: 0.85 }),
    );
    inner.rotation.x = Math.PI / 2;
    inner.position.y = 0.06;
    animatedRings.push(inner);

    const beam = new THREE.Mesh(
      new THREE.CylinderGeometry(0.46, 0.62, 0.78, 24, 1, true),
      new THREE.MeshBasicMaterial({
        color: 0x35e0d5,
        transparent: true,
        opacity: 0.14,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    beam.position.y = 0.39;
    group.add(outer, inner, beam);
  } else if (theme === 'alexandria') {
    const brassMat = new THREE.MeshStandardMaterial({
      color: 0xeac26b,
      roughness: 0.28,
      metalness: 0.88,
    });
    const baseRim = new THREE.Mesh(new THREE.TorusGeometry(0.69, 0.045, 10, 32), brassMat);
    baseRim.rotation.x = Math.PI / 2;
    baseRim.position.y = 0.045;
    group.add(baseRim);

    const armillary1 = new THREE.Mesh(
      new THREE.TorusGeometry(0.56, 0.022, 8, 32),
      new THREE.MeshStandardMaterial({
        color: 0xf0c975,
        emissive: 0x2674f0,
        emissiveIntensity: 0.42,
        roughness: 0.24,
        metalness: 0.9,
      }),
    );
    armillary1.position.y = 0.38;
    armillary1.rotation.x = Math.PI / 2.6;

    const armillary2 = new THREE.Mesh(
      new THREE.TorusGeometry(0.42, 0.018, 8, 28),
      new THREE.MeshBasicMaterial({ color: 0x6ba6ff, transparent: true, opacity: 0.82 }),
    );
    armillary2.position.y = 0.38;
    armillary2.rotation.x = -Math.PI / 2.8;

    animatedRings.push(armillary1, armillary2);

    const beam = new THREE.Mesh(
      new THREE.CylinderGeometry(0.42, 0.58, 0.84, 24, 1, true),
      new THREE.MeshBasicMaterial({
        color: 0x4298ff,
        transparent: true,
        opacity: 0.15,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    beam.position.y = 0.42;
    group.add(armillary1, armillary2, beam);
  } else {
    const marbleMat = new THREE.MeshStandardMaterial({ color: 0xd8d2c4, roughness: 0.72 });
    const heights = [0.54, 0.38, 0.48, 0.62];
    corners.forEach(([cx, cz], i) => {
      const h = heights[i];
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.095, h, 10), marbleMat);
      col.position.set(cx, h / 2, cz);
      col.castShadow = true;
      col.receiveShadow = true;
      const base = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.06, 0.22), marbleMat);
      base.position.set(cx, 0.03, cz);
      group.add(col, base);
    });

    const outer = new THREE.Mesh(
      new THREE.TorusGeometry(0.67, 0.042, 8, 32),
      new THREE.MeshStandardMaterial({
        color: 0x4ce4ff,
        emissive: 0x26b2e8,
        emissiveIntensity: 0.9,
        roughness: 0.25,
      }),
    );
    outer.rotation.x = Math.PI / 2;
    outer.position.y = 0.045;

    const inner = new THREE.Mesh(
      new THREE.TorusGeometry(0.44, 0.026, 8, 24),
      new THREE.MeshBasicMaterial({ color: 0xcefaff, transparent: true, opacity: 0.82 }),
    );
    inner.rotation.x = Math.PI / 2;
    inner.position.y = 0.06;
    animatedRings.push(inner);

    const beam = new THREE.Mesh(
      new THREE.CylinderGeometry(0.48, 0.6, 0.82, 24, 1, true),
      new THREE.MeshBasicMaterial({
        color: 0x4ce4ff,
        transparent: true,
        opacity: 0.14,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    beam.position.y = 0.41;
    group.add(outer, inner, beam);
  }

  markOwned(group);
  return { group, animatedRings };
}

// ============================================================================
// 4. AAA GUARDIANS & THEME-MATCHED PLAYABLE HEROES
// ============================================================================

function cloneAndStyleMaterials(
  modelRoot: THREE.Object3D,
  tintHex?: number,
  metalnessBoost?: number,
  roughnessOverride?: number,
): void {
  if (tintHex === undefined && metalnessBoost === undefined && roughnessOverride === undefined) {
    return;
  }
  const tint = tintHex !== undefined ? new THREE.Color(tintHex) : null;
  modelRoot.traverse((obj) => {
    if (!(obj instanceof THREE.Mesh) || !obj.material) return;
    const cloneMat = (m: THREE.Material): THREE.Material => {
      const cloned = m.clone();
      if (cloned instanceof THREE.MeshStandardMaterial) {
        if (tint) cloned.color.multiply(tint);
        if (metalnessBoost !== undefined) {
          cloned.metalness = Math.min(0.95, Math.max(cloned.metalness, metalnessBoost));
          cloned.envMapIntensity = 1.65;
        }
        if (roughnessOverride !== undefined) {
          cloned.roughness = roughnessOverride;
        }
      }
      return cloned;
    };
    obj.material = Array.isArray(obj.material)
      ? obj.material.map(cloneMat)
      : cloneMat(obj.material);
    obj.userData['clonedMaterials'] = true;
  });
}

function normalizeProceduralActor(root: THREE.Group, targetHeight: number): void {
  root.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(root);
  const h = box.max.y - box.min.y;
  const scale = h > 1e-4 ? targetHeight / h : 1;
  root.scale.setScalar(scale);
  root.position.y = -box.min.y * scale;
}

function findSkeletonBone(
  root: THREE.Object3D,
  patterns: readonly RegExp[],
): THREE.Object3D | null {
  for (const rx of patterns) {
    let found: THREE.Object3D | null = null;
    root.traverse((obj) => {
      if (!found && rx.test(obj.name)) {
        found = obj;
      }
    });
    if (found) return found;
  }
  return null;
}

/**
 * Safely re-parents world-positioned gear/headgear onto a real GLTF skeleton bone so horns,
 * crests, capes, and weapons move organically with idle breathing & walk cycles.
 */
function attachToSkeletonBone(
  actorGroup: THREE.Group,
  modelRoot: THREE.Object3D,
  partGroup: THREE.Group,
  bonePatterns: readonly RegExp[],
): void {
  markOwned(partGroup);
  actorGroup.add(partGroup);
  actorGroup.updateMatrixWorld(true);
  const bone = findSkeletonBone(modelRoot, bonePatterns);
  if (bone) {
    bone.updateWorldMatrix(true, false);
    bone.attach(partGroup);
  }
}

function createPaintedFaceTexture(kind: 'soldier' | 'scholar' | 'raider'): THREE.CanvasTexture {
  const w = 128;
  const h = 128;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    // Base skin tone across sphere UV (front face sits at u=0.25..0.75; centered at u=0.5 after rotation.y=-PI/2)
    ctx.fillStyle = kind === 'raider' ? '#a8724a' : '#c99672';
    ctx.fillRect(0, 0, w, h);

    const cx = w * 0.5;
    // Soft cheek/jaw shading
    const jaw = ctx.createLinearGradient(0, h * 0.5, 0, h);
    jaw.addColorStop(0, 'rgba(70, 38, 22, 0)');
    jaw.addColorStop(1, 'rgba(55, 28, 16, 0.35)');
    ctx.fillStyle = jaw;
    ctx.fillRect(0, h * 0.5, w, h * 0.5);

    // Eyebrows
    ctx.strokeStyle = kind === 'scholar' ? '#2c1c10' : '#3a2718';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx - 18, h * 0.43);
    ctx.lineTo(cx - 6, h * 0.45);
    ctx.moveTo(cx + 6, h * 0.45);
    ctx.lineTo(cx + 18, h * 0.43);
    ctx.stroke();

    // Eyes with crisp highlights
    for (const dx of [-12, 12]) {
      ctx.fillStyle = '#f2ede4';
      ctx.beginPath();
      ctx.ellipse(cx + dx, h * 0.5, 5, 3, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = kind === 'raider' ? '#28180a' : '#2a3a4a';
      ctx.beginPath();
      ctx.arc(cx + dx, h * 0.5, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Nose shadow & mouth/beard
    ctx.fillStyle = 'rgba(90, 50, 30, 0.35)';
    ctx.fillRect(cx - 2, h * 0.52, 4, 11);

    if (kind === 'scholar') {
      ctx.fillStyle = '#332012';
      ctx.beginPath();
      ctx.arc(cx, h * 0.74, 22, 0, Math.PI * 2);
      ctx.fill();
    } else if (kind === 'soldier') {
      ctx.fillStyle = 'rgba(65, 42, 26, 0.32)';
      ctx.fillRect(cx - 12, h * 0.66, 24, 10);
      ctx.fillStyle = '#6e4032';
      ctx.fillRect(cx - 7, h * 0.67, 14, 3);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createWwiCoatTexture(baseHex: string): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, size, size);

    // Subtle wool twill weave
    ctx.fillStyle = 'rgba(0, 0, 0, 0.08)';
    for (let y = 0; y < size; y += 4) {
      ctx.fillRect(0, y, size, 1);
    }

    // Center coat placket seam + brass buttons
    ctx.fillStyle = 'rgba(18, 15, 10, 0.4)';
    ctx.fillRect(size * 0.49, 0, 4, size);
    ctx.fillStyle = '#d9b152';
    for (let y = 36; y <= 156; y += 30) {
      ctx.beginPath();
      ctx.arc(size * 0.5, y, 4, 0, Math.PI * 2);
      ctx.fill();
    }

    // Stitched breast pockets
    ctx.strokeStyle = 'rgba(20, 16, 10, 0.45)';
    ctx.lineWidth = 2.5;
    for (const px of [size * 0.28, size * 0.58]) {
      ctx.strokeRect(px, 52, 34, 38);
      ctx.fillStyle = 'rgba(0,0,0,0.12)';
      ctx.fillRect(px, 52, 34, 12);
    }

    // Mud splatter along the trench coat hem
    const mud = ctx.createLinearGradient(0, size * 0.72, 0, size);
    mud.addColorStop(0, 'rgba(42, 30, 18, 0)');
    mud.addColorStop(1, 'rgba(38, 26, 15, 0.68)');
    ctx.fillStyle = mud;
    ctx.fillRect(0, size * 0.72, size, size * 0.28);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createAutomatonPlateTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createLinearGradient(0, 0, size, size);
    grad.addColorStop(0, '#f2ca68');
    grad.addColorStop(0.5, '#d4a23c');
    grad.addColorStop(1, '#9f7424');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);

    // Panel seams + verdigris patina lines + bronze rivets
    ctx.strokeStyle = '#3d2c12';
    ctx.lineWidth = 3;
    ctx.strokeRect(10, 10, size - 20, size - 20);
    ctx.strokeRect(10, size * 0.5, size - 20, 2);

    ctx.fillStyle = 'rgba(45, 138, 126, 0.28)';
    ctx.fillRect(14, size * 0.46, size - 28, 14);
    ctx.fillRect(14, size - 28, size - 28, 14);

    ctx.fillStyle = '#fff0b8';
    for (let x = 24; x < size - 16; x += 36) {
      ctx.beginPath();
      ctx.arc(x, 22, 3.5, 0, Math.PI * 2);
      ctx.arc(x, size - 22, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createScholarRobeTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#e7ddc6';
    ctx.fillRect(0, 0, size, size);
    // Vertical chiton pleats
    for (let x = 0; x < size; x += 16) {
      ctx.fillStyle = 'rgba(110, 96, 74, 0.14)';
      ctx.fillRect(x, 0, 4, size);
    }
    // Royal-blue Greek key embroidery along hem
    ctx.fillStyle = '#1b4b92';
    ctx.fillRect(0, size - 44, size, 32);
    ctx.strokeStyle = '#e8c15e';
    ctx.lineWidth = 3;
    for (let x = 8; x < size; x += 24) {
      ctx.strokeRect(x, size - 38, 16, 20);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createFlashlightBeamTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createLinearGradient(0, 0, 0, 128);
    grad.addColorStop(0, 'rgba(255, 240, 190, 0.38)');
    grad.addColorStop(0.55, 'rgba(235, 220, 170, 0.12)');
    grad.addColorStop(1, 'rgba(220, 205, 160, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 64, 128);
  }
  return new THREE.CanvasTexture(canvas);
}

/**
 * Applies AAA PBR material upgrades, bone-parented sculpted weapons/regalia, and HDR eye flares
 * to GLTF-backed Guardians.
 */
export function applyThemeEnemyStyling(
  actorGroup: THREE.Group,
  modelRoot: THREE.Object3D,
  blueprint: ThemeEnemyBlueprint,
  glowTex?: THREE.CanvasTexture,
): GuardianVfx {
  const vfx: GuardianVfx = { flares: [] };
  if (blueprint.scaleMultiplier) {
    const [sx, sy, sz] = blueprint.scaleMultiplier;
    modelRoot.scale.multiply(new THREE.Vector3(sx, sy, sz));
  }

  cloneAndStyleMaterials(
    modelRoot,
    blueprint.tintHex,
    blueprint.metalnessBoost,
    blueprint.roughnessOverride,
  );

  actorGroup.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(modelRoot);
  const h = Math.max(1.1, box.max.y - box.min.y);

  const metalBump = createBrushedMetalBump();
  const fabricBump = createFabricGrainBump();

  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xf0c55b,
    bumpMap: metalBump,
    bumpScale: 0.015,
    roughness: 0.22,
    metalness: 0.92,
    envMapIntensity: 1.9,
  });
  const lapisMat = new THREE.MeshStandardMaterial({
    color: 0x184896,
    bumpMap: fabricBump,
    bumpScale: 0.012,
    roughness: 0.36,
    metalness: 0.32,
  });
  const crimsonMat = new THREE.MeshStandardMaterial({
    color: 0x9e1b18,
    bumpMap: fabricBump,
    bumpScale: 0.018,
    roughness: 0.68,
    metalness: 0.08,
  });
  const darkBronzeMat = new THREE.MeshStandardMaterial({
    color: 0x453320,
    bumpMap: metalBump,
    bumpScale: 0.018,
    roughness: 0.36,
    metalness: 0.82,
    envMapIntensity: 1.6,
  });
  const damascusMat = new THREE.MeshStandardMaterial({
    color: 0xc4ccd4,
    bumpMap: metalBump,
    bumpScale: 0.02,
    roughness: 0.22,
    metalness: 0.94,
    envMapIntensity: 2.0,
  });

  const headParts = new THREE.Group();
  const torsoParts = new THREE.Group();

  const addFlare = (
    parent: THREE.Group,
    x: number,
    y: number,
    z: number,
    color: number,
    s = 0.14,
  ) => {
    if (!glowTex) return;
    const sp = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: glowTex,
        color,
        transparent: true,
        opacity: 0.85,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    sp.position.set(x, y, z);
    sp.scale.set(s, s, 1);
    parent.add(sp);
    vfx.flares.push(sp);
  };

  switch (blueprint.style) {
    case 'pharaonic-guard': {
      const crest = new THREE.Mesh(createSweepingCrestGeometry(), goldMat);
      crest.rotation.y = Math.PI / 2;
      crest.position.set(0, h + 0.05, -0.02);
      crest.castShadow = true;
      headParts.add(crest);

      const collarOuter = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.042, 8, 20), goldMat);
      collarOuter.rotation.x = Math.PI / 2;
      collarOuter.position.set(0, h * 0.74, 0.02);
      const collarInlay = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.035, 8, 20), lapisMat);
      collarInlay.rotation.x = Math.PI / 2;
      collarInlay.position.set(0, h * 0.75, 0.02);
      torsoParts.add(collarOuter, collarInlay);
      break;
    }
    case 'pharaonic-mummy': {
      const collarGold = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.04, 8, 20), goldMat);
      collarGold.rotation.x = Math.PI / 2;
      collarGold.position.set(0, h * 0.75, 0.02);
      const collarLapis = new THREE.Mesh(new THREE.TorusGeometry(0.185, 0.028, 8, 20), lapisMat);
      collarLapis.rotation.x = Math.PI / 2;
      collarLapis.position.set(0, h * 0.76, 0.025);
      torsoParts.add(collarGold, collarLapis);

      const uraeus = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.13, 6), goldMat);
      uraeus.position.set(0, h * 0.96, 0.16);
      uraeus.rotation.x = 0.25;
      headParts.add(uraeus);

      const eyeMat = new THREE.MeshBasicMaterial({ color: 0x7affdf });
      for (const sx of [-0.048, 0.048]) {
        const eye = new THREE.Mesh(new THREE.SphereGeometry(0.018, 6, 6), eyeMat);
        eye.position.set(sx, h * 0.89, 0.14);
        headParts.add(eye);
        addFlare(headParts, sx, h * 0.89, 0.16, 0x5effd0, 0.13);
      }
      break;
    }
    case 'pharaonic-anubis': {
      const obsidianMat = new THREE.MeshStandardMaterial({
        color: 0x16151c,
        bumpMap: metalBump,
        bumpScale: 0.01,
        roughness: 0.34,
        metalness: 0.45,
        envMapIntensity: 1.5,
      });

      const skull = new THREE.Mesh(new THREE.SphereGeometry(0.14, 14, 12), obsidianMat);
      skull.scale.set(0.92, 1.05, 1.08);
      skull.position.set(0, h * 0.9, 0.02);
      const snout = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.088, 0.24, 10), obsidianMat);
      snout.rotation.x = Math.PI / 2 + 0.12;
      snout.position.set(0, h * 0.87, 0.18);
      const nose = new THREE.Mesh(new THREE.SphereGeometry(0.038, 8, 8), obsidianMat);
      nose.position.set(0, h * 0.855, 0.295);
      headParts.add(skull, snout, nose);

      for (const sx of [-0.085, 0.085]) {
        const ear = new THREE.Mesh(new THREE.ConeGeometry(0.048, 0.32, 8), obsidianMat);
        ear.position.set(sx, h + 0.11, -0.01);
        ear.rotation.z = -sx * 0.9;
        ear.castShadow = true;
        const innerEar = new THREE.Mesh(new THREE.ConeGeometry(0.024, 0.24, 6), goldMat);
        innerEar.position.set(sx, h + 0.1, 0.02);
        innerEar.rotation.z = -sx * 0.9;
        headParts.add(ear, innerEar);
      }

      for (const sx of [-0.18, 0.18]) {
        const flap = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 0.34, 8), lapisMat);
        flap.scale.set(0.8, 1, 1.3);
        flap.position.set(sx, h * 0.8, 0.02);
        flap.rotation.z = sx * 0.65;
        headParts.add(flap);
        for (let st = 0; st < 3; st++) {
          const band = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.028, 0.17), goldMat);
          band.position.set(sx, h * 0.74 + st * 0.075, 0.025);
          band.rotation.z = sx * 0.65;
          headParts.add(band);
        }
      }

      const eyeMat = new THREE.MeshBasicMaterial({ color: 0xffe478 });
      for (const sx of [-0.056, 0.056]) {
        const eye = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 8), eyeMat);
        eye.position.set(sx, h * 0.91, 0.13);
        headParts.add(eye);
        addFlare(headParts, sx, h * 0.91, 0.155, 0xffcc42, 0.16);
      }

      const staff = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.026, 1.56, 10), goldMat);
      staff.position.set(0.39, 0.8, 0.18);
      staff.castShadow = true;
      const crossbar = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.04, 0.04), goldMat);
      crossbar.position.set(0.39, 1.4, 0.18);
      const loop = new THREE.Mesh(new THREE.TorusGeometry(0.095, 0.026, 10, 22), goldMat);
      loop.scale.set(0.84, 1.18, 1);
      loop.position.set(0.39, 1.54, 0.18);
      const coreOrb = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.044, 1),
        new THREE.MeshBasicMaterial({ color: 0x62fff2 }),
      );
      coreOrb.position.set(0.39, 1.54, 0.18);
      torsoParts.add(staff, crossbar, loop, coreOrb);
      addFlare(torsoParts, 0.39, 1.54, 0.18, 0x3ef2e6, 0.36);
      break;
    }
    case 'alexandria-hoplite': {
      const crest = new THREE.Mesh(createSweepingCrestGeometry(), lapisMat);
      crest.rotation.y = Math.PI / 2;
      crest.position.set(0, h + 0.05, -0.02);
      crest.castShadow = true;
      headParts.add(crest);

      const cape = new THREE.Mesh(
        new THREE.CylinderGeometry(0.2, 0.34, 0.82, 10, 1, true, Math.PI * 0.65, Math.PI * 0.7),
        lapisMat,
      );
      cape.position.set(0, h * 0.44, -0.04);
      cape.castShadow = true;
      const clasp = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 8), goldMat);
      clasp.position.set(0.16, h * 0.72, 0.1);
      torsoParts.add(cape, clasp);
      break;
    }
    case 'greek-spartan': {
      const crest = new THREE.Mesh(createSweepingCrestGeometry(), crimsonMat);
      crest.rotation.y = Math.PI / 2;
      crest.position.set(0, h + 0.06, -0.03);
      crest.castShadow = true;
      headParts.add(crest);

      const cape = new THREE.Mesh(
        new THREE.CylinderGeometry(0.22, 0.36, 0.88, 12, 1, true, Math.PI * 0.62, Math.PI * 0.76),
        crimsonMat,
      );
      cape.position.set(0, h * 0.42, -0.04);
      cape.castShadow = true;
      const clasp = new THREE.Mesh(new THREE.SphereGeometry(0.042, 8, 8), goldMat);
      clasp.position.set(-0.16, h * 0.73, 0.11);
      torsoParts.add(cape, clasp);
      break;
    }
    case 'greek-minotaur': {
      const furMat = new THREE.MeshStandardMaterial({
        color: 0x452616,
        bumpMap: fabricBump,
        bumpScale: 0.03,
        roughness: 0.92,
      });
      const ivoryMat = new THREE.MeshStandardMaterial({
        color: 0xeae0c2,
        bumpMap: metalBump,
        bumpScale: 0.015,
        roughness: 0.46,
        metalness: 0.08,
      });

      const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.18, 14, 12), furMat);
      cranium.scale.set(1.05, 0.96, 1.12);
      cranium.position.set(0, h * 0.91, 0.04);
      cranium.castShadow = true;
      const muzzle = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.125, 0.22, 10), furMat);
      muzzle.rotation.x = Math.PI / 2 + 0.2;
      muzzle.position.set(0, h * 0.86, 0.19);
      const noseRing = new THREE.Mesh(new THREE.TorusGeometry(0.048, 0.014, 8, 18), goldMat);
      noseRing.position.set(0, h * 0.81, 0.29);
      headParts.add(cranium, muzzle, noseRing);

      const eyeMat = new THREE.MeshBasicMaterial({ color: 0xff5430 });
      for (const sx of [-0.075, 0.075]) {
        const eye = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 8), eyeMat);
        eye.position.set(sx, h * 0.92, 0.17);
        headParts.add(eye);
        addFlare(headParts, sx, h * 0.92, 0.19, 0xff4526, 0.16);
      }

      for (const sx of [-1, 1] as const) {
        const horn = createMinotaurHorn(sx, ivoryMat);
        horn.position.set(0, h * 0.95, 0.03);
        headParts.add(horn);
      }

      const harness = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.038, 8, 20), darkBronzeMat);
      harness.rotation.x = Math.PI / 2;
      harness.position.set(0, h * 0.72, 0);
      const beltBoss = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.04, 14), goldMat);
      beltBoss.rotation.x = Math.PI / 2;
      beltBoss.position.set(0, h * 0.48, 0.24);

      const axeHandle = new THREE.Mesh(
        new THREE.CylinderGeometry(0.026, 0.03, 1.5, 10),
        darkBronzeMat,
      );
      axeHandle.position.set(0.45, 0.74, 0.22);
      axeHandle.rotation.x = 0.24;
      axeHandle.castShadow = true;
      const labrysBlade = new THREE.Mesh(createLabrysBladeGeometry(), damascusMat);
      labrysBlade.position.set(0.45, 1.32, 0.36);
      labrysBlade.rotation.x = 0.24;
      labrysBlade.castShadow = true;
      const pommel = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 8), goldMat);
      pommel.position.set(0.45, 0.06, 0.05);
      torsoParts.add(harness, beltBoss, axeHandle, labrysBlade, pommel);
      break;
    }
    case 'greek-archer': {
      const cloakMat = new THREE.MeshStandardMaterial({
        color: 0x26588a,
        bumpMap: fabricBump,
        bumpScale: 0.02,
        roughness: 0.84,
      });
      const bowWood = new THREE.MeshStandardMaterial({ color: 0x5c3618, roughness: 0.72 });

      const cape = new THREE.Mesh(
        new THREE.CylinderGeometry(0.18, 0.32, 0.8, 10, 1, true, Math.PI * 0.65, Math.PI * 0.7),
        cloakMat,
      );
      cape.position.set(0, h * 0.45, -0.05);
      torsoParts.add(cape);

      const eyeMat = new THREE.MeshBasicMaterial({ color: 0x6ae8ff });
      for (const sx of [-0.045, 0.045]) {
        const eye = new THREE.Mesh(new THREE.SphereGeometry(0.017, 6, 6), eyeMat);
        eye.position.set(sx, h * 0.9, 0.13);
        headParts.add(eye);
        addFlare(headParts, sx, h * 0.9, 0.15, 0x5ce0ff, 0.12);
      }

      const quiver = new THREE.Mesh(
        new THREE.CylinderGeometry(0.058, 0.045, 0.46, 10),
        darkBronzeMat,
      );
      quiver.position.set(0.14, h * 0.68, -0.22);
      quiver.rotation.z = -0.34;
      torsoParts.add(quiver);
      for (let i = -1; i <= 1; i++) {
        const fletch = new THREE.Mesh(new THREE.ConeGeometry(0.02, 0.08, 4), crimsonMat);
        fletch.position.set(0.2 + i * 0.025, h * 0.88, -0.22);
        torsoParts.add(fletch);
      }

      const bowCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.34, h * 0.25, 0.16),
        new THREE.Vector3(-0.34, h * 0.42, 0.34),
        new THREE.Vector3(-0.34, h * 0.58, 0.38),
        new THREE.Vector3(-0.34, h * 0.74, 0.34),
        new THREE.Vector3(-0.34, h * 0.91, 0.16),
      ]);
      const bow = new THREE.Mesh(new THREE.TubeGeometry(bowCurve, 20, 0.02, 8, false), bowWood);
      bow.castShadow = true;
      const bowstring = new THREE.Mesh(
        new THREE.CylinderGeometry(0.004, 0.004, h * 0.66, 4),
        new THREE.MeshBasicMaterial({ color: 0xe6dec8 }),
      );
      bowstring.position.set(-0.34, h * 0.58, 0.16);
      const arrow = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.55, 6), bowWood);
      arrow.rotation.x = Math.PI / 2;
      arrow.position.set(-0.34, h * 0.58, 0.35);
      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.07, 4), damascusMat);
      tip.rotation.x = Math.PI / 2;
      tip.position.set(-0.34, h * 0.58, 0.64);
      torsoParts.add(bow, bowstring, arrow, tip);
      break;
    }
    default:
      break;
  }

  // Bone-parent headgear to real Head bone and capes/weapons to Spine bone for organic animation!
  if (headParts.children.length > 0) {
    attachToSkeletonBone(actorGroup, modelRoot, headParts, [/^Bip001 Head$/i, /^Head$/i]);
  }
  if (torsoParts.children.length > 0) {
    attachToSkeletonBone(actorGroup, modelRoot, torsoParts, [
      /^Spine02$/i,
      /^Bip001 Spine1$/i,
      /^Spine01$/i,
      /^Spine$/i,
    ]);
  }
  return vfx;
}

/**
 * Applies theme hero styling & bone-parented regalia to GLTF-backed Heroes.
 */
export function applyThemeHeroStyling(
  actorGroup: THREE.Group,
  modelRoot: THREE.Object3D,
  blueprint: HeroBlueprint,
): void {
  cloneAndStyleMaterials(
    modelRoot,
    blueprint.tintHex,
    blueprint.metalnessBoost,
    blueprint.roughnessOverride,
  );

  if (blueprint.style !== 'greek-champion') return;

  actorGroup.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(modelRoot);
  const h = Math.max(1.1, box.max.y - box.min.y);
  const fabricBump = createFabricGrainBump();

  const athenianBlue = new THREE.MeshStandardMaterial({
    color: 0x1a56b8,
    bumpMap: fabricBump,
    bumpScale: 0.015,
    roughness: 0.52,
    metalness: 0.14,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xf4c860,
    roughness: 0.24,
    metalness: 0.9,
    envMapIntensity: 1.9,
  });

  const headParts = new THREE.Group();
  const crest = new THREE.Mesh(createSweepingCrestGeometry(), athenianBlue);
  crest.rotation.y = Math.PI / 2;
  crest.position.set(0, h + 0.06, -0.02);
  crest.castShadow = true;
  headParts.add(crest);

  const torsoParts = new THREE.Group();
  const cape = new THREE.Mesh(
    new THREE.CylinderGeometry(0.2, 0.36, 0.84, 12, 1, true, Math.PI * 0.62, Math.PI * 0.76),
    athenianBlue,
  );
  cape.position.set(0, h * 0.43, -0.04);
  cape.castShadow = true;
  const clasp = new THREE.Mesh(new THREE.SphereGeometry(0.042, 8, 8), goldMat);
  clasp.position.set(0.16, h * 0.73, 0.1);
  torsoParts.add(cape, clasp);

  attachToSkeletonBone(actorGroup, modelRoot, headParts, [/^Bip001 Head$/i, /^Head$/i]);
  attachToSkeletonBone(actorGroup, modelRoot, torsoParts, [
    /^Bip001 Spine1$/i,
    /^Spine02$/i,
    /^Spine$/i,
  ]);
}

/**
 * AAA Sculpted Articulated Alexandrian Desert Raider (dual Damascus shamshirs, wrapped turban & veil).
 */
export function buildAlexandriaRaiderVisual(glowTex?: THREE.CanvasTexture): {
  root: THREE.Group;
  rig: ProceduralBipedRig;
  vfx: GuardianVfx;
} {
  const root = new THREE.Group();
  const vfx: GuardianVfx = { flares: [] };
  const metalBump = createBrushedMetalBump();
  const fabricBump = createFabricGrainBump();
  const faceTex = createPaintedFaceTexture('raider');

  const clothMat = new THREE.MeshStandardMaterial({
    color: 0x6b543a,
    bumpMap: fabricBump,
    bumpScale: 0.02,
    roughness: 0.86,
  });
  const turbanMat = new THREE.MeshStandardMaterial({
    color: 0xdcc59b,
    bumpMap: fabricBump,
    bumpScale: 0.02,
    roughness: 0.84,
  });
  const veilMat = new THREE.MeshStandardMaterial({ color: 0x2c241d, roughness: 0.9 });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xb67d52, roughness: 0.72 });
  const faceMat = new THREE.MeshStandardMaterial({ map: faceTex, roughness: 0.72 });
  const crimsonMat = new THREE.MeshStandardMaterial({
    color: 0x9c2420,
    bumpMap: fabricBump,
    bumpScale: 0.015,
    roughness: 0.74,
  });
  const bronzeMat = new THREE.MeshStandardMaterial({
    color: 0xc29346,
    bumpMap: metalBump,
    bumpScale: 0.015,
    roughness: 0.28,
    metalness: 0.86,
    envMapIntensity: 1.7,
  });
  const bladeMat = new THREE.MeshStandardMaterial({
    color: 0xd2dce4,
    bumpMap: metalBump,
    bumpScale: 0.02,
    roughness: 0.2,
    metalness: 0.94,
    envMapIntensity: 2.0,
  });

  const makeLeg = (sx: number): { leg: THREE.Group; knee: THREE.Group } => {
    const leg = new THREE.Group();
    leg.position.set(sx * 0.12, 0.58, 0);
    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.072, 0.26, 10), clothMat);
    thigh.position.y = -0.13;
    thigh.castShadow = true;
    const knee = new THREE.Group();
    knee.position.y = -0.26;
    const calf = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.06, 0.17, 10), clothMat);
    calf.position.y = -0.085;
    calf.castShadow = true;
    const boot = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.068, 0.18, 10), veilMat);
    boot.position.set(0, -0.23, 0.02);
    knee.add(calf, boot);
    leg.add(thigh, knee);
    return { leg, knee };
  };
  const lLeg = makeLeg(-1);
  const rLeg = makeLeg(1);
  root.add(lLeg.leg, rLeg.leg);

  const torso = new THREE.Group();
  torso.position.y = 0.58;
  root.add(torso);

  // Tunic skirt + athletic vest + crimson waist sash
  const skirt = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 0.3, 12), clothMat);
  skirt.position.y = 0.02;
  skirt.castShadow = true;
  const chest = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.17, 0.44, 12), clothMat);
  chest.scale.set(1.05, 1, 0.72);
  chest.position.y = 0.34;
  chest.castShadow = true;
  const sash = new THREE.Mesh(new THREE.TorusGeometry(0.185, 0.048, 8, 20), crimsonMat);
  sash.rotation.x = Math.PI / 2;
  sash.position.y = 0.15;
  const sashTail = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.26, 0.03), crimsonMat);
  sashTail.position.set(0, 0.0, 0.19);
  const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.055, 8, 18), turbanMat);
  scarf.rotation.x = Math.PI / 2;
  scarf.position.y = 0.55;
  torso.add(skirt, chest, sash, sashTail, scarf);

  // Painted head + layered wrapped desert turban + dark lower face veil + intense eyes
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.135, 14, 12), faceMat);
  head.position.set(0, 0.7, 0);
  head.rotation.y = -Math.PI / 2;
  const veil = new THREE.Mesh(new THREE.CylinderGeometry(0.135, 0.125, 0.1, 12), veilMat);
  veil.position.set(0, 0.655, 0.015);
  const turbanBase = new THREE.Mesh(new THREE.TorusGeometry(0.145, 0.068, 10, 22), turbanMat);
  turbanBase.rotation.x = Math.PI / 2;
  turbanBase.position.set(0, 0.77, 0);
  const turbanCrown = new THREE.Mesh(new THREE.SphereGeometry(0.145, 12, 10), turbanMat);
  turbanCrown.scale.set(1.05, 0.7, 1.05);
  turbanCrown.position.set(0, 0.81, 0);
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0xffd27a });
  for (const sx of [-0.046, 0.046]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.014, 6, 6), eyeMat);
    eye.position.set(sx, 0.71, 0.126);
    torso.add(eye);
  }
  torso.add(head, veil, turbanBase, turbanCrown);

  // Muscular multi-jointed arms with bronze bracers + dual beveled curved Damascus daggers
  const makeArmedArm = (sx: number): { arm: THREE.Group; elbow: THREE.Group } => {
    const arm = new THREE.Group();
    arm.position.set(sx * 0.25, 0.5, 0);
    arm.rotation.x = -0.35;
    arm.rotation.z = sx * 0.14;
    const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.056, 0.24, 10), skinMat);
    upper.position.y = -0.11;
    upper.castShadow = true;
    const elbow = new THREE.Group();
    elbow.position.y = -0.22;
    elbow.rotation.x = -0.22;
    const bracer = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.052, 0.2, 10), bronzeMat);
    bracer.position.y = -0.1;
    bracer.castShadow = true;
    const fist = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 8), skinMat);
    fist.position.y = -0.21;
    const guard = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.025, 0.03), bronzeMat);
    guard.position.set(0, -0.21, 0.06);
    const blade = new THREE.Mesh(createCurvedDaggerGeometry(), bladeMat);
    blade.rotation.x = Math.PI / 2;
    blade.position.set(-0.015, -0.21, 0.07);
    blade.castShadow = true;
    elbow.add(bracer, fist, guard, blade);
    arm.add(upper, elbow);
    return { arm, elbow };
  };
  const lArm = makeArmedArm(-1);
  const rArm = makeArmedArm(1);
  torso.add(lArm.arm, rArm.arm);

  normalizeProceduralActor(root, ENEMY_HEIGHT);

  if (glowTex) {
    for (const sx of [-0.046, 0.046]) {
      const sp = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: glowTex,
          color: 0xffbf58,
          transparent: true,
          opacity: 0.72,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        }),
      );
      sp.position.set(sx, 0.71, 0.145);
      sp.scale.set(0.11, 0.11, 1);
      torso.add(sp);
      vfx.flares.push(sp);
    }
  }

  markOwned(root);
  return {
    root,
    rig: {
      torso,
      leftLeg: lLeg.leg,
      rightLeg: rLeg.leg,
      leftKnee: lLeg.knee,
      rightKnee: rLeg.knee,
      leftArm: lArm.arm,
      rightArm: rArm.arm,
      leftElbow: lArm.elbow,
      rightElbow: rArm.elbow,
      baseTorsoY: 0.58,
      baseLeftArmX: -0.35,
      baseRightArmX: -0.35,
      phase: Math.random() * Math.PI * 2,
    },
    vfx,
  };
}

/**
 * AAA Sculpted Articulated Golden Pharaoh Automaton (ancient bronze clockwork sentinel).
 */
export function buildGoldenAutomatonVisual(glowTex?: THREE.CanvasTexture): {
  root: THREE.Group;
  rig: ProceduralBipedRig;
  vfx: GuardianVfx;
} {
  const root = new THREE.Group();
  const vfx: GuardianVfx = { flares: [] };
  const metalBump = createBrushedMetalBump();
  const plateTex = createAutomatonPlateTexture();

  const goldArmor = new THREE.MeshStandardMaterial({
    map: plateTex,
    color: 0xf2d488,
    bumpMap: metalBump,
    bumpScale: 0.022,
    roughness: 0.24,
    metalness: 0.92,
    envMapIntensity: 2.0,
  });
  const darkJoint = new THREE.MeshStandardMaterial({
    color: 0x2b241d,
    bumpMap: metalBump,
    bumpScale: 0.018,
    roughness: 0.42,
    metalness: 0.85,
  });
  const lapisMat = new THREE.MeshStandardMaterial({
    color: 0x1a4c94,
    roughness: 0.34,
    metalness: 0.35,
  });
  const glowMat = new THREE.MeshBasicMaterial({ color: 0xffe885 });

  const makeLeg = (sx: number): { leg: THREE.Group; knee: THREE.Group } => {
    const leg = new THREE.Group();
    leg.position.set(sx * 0.16, 0.6, 0);
    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.098, 0.082, 0.28, 10), goldArmor);
    thigh.position.y = -0.14;
    thigh.castShadow = true;
    const knee = new THREE.Group();
    knee.position.y = -0.29;
    const kneeJoint = new THREE.Mesh(new THREE.SphereGeometry(0.088, 10, 10), darkJoint);
    const greave = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.1, 0.28, 10), goldArmor);
    greave.position.y = -0.16;
    greave.castShadow = true;
    const foot = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.08, 0.22), goldArmor);
    foot.position.set(0, -0.29, 0.03);
    knee.add(kneeJoint, greave, foot);
    leg.add(thigh, knee);
    return { leg, knee };
  };
  const lLeg = makeLeg(-1);
  const rLeg = makeLeg(1);
  root.add(lLeg.leg, rLeg.leg);

  const torso = new THREE.Group();
  torso.position.y = 0.6;
  root.add(torso);

  const pelvis = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.14, 0.2, 10), goldArmor);
  pelvis.position.y = 0.06;
  const waist = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.17, 0.14, 10), darkJoint);
  waist.position.y = 0.2;
  const chest = new THREE.Mesh(new THREE.CylinderGeometry(0.29, 0.2, 0.38, 12), goldArmor);
  chest.scale.set(1.06, 1, 0.8);
  chest.position.y = 0.44;
  chest.castShadow = true;
  const coreRing = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.018, 8, 18), darkJoint);
  coreRing.position.set(0, 0.44, 0.21);
  const coreGlow = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 10), glowMat);
  coreGlow.position.set(0, 0.44, 0.21);
  torso.add(pelvis, waist, chest, coreRing, coreGlow);

  // Sculpted golden Pharaoh death mask + Nemes headdress + glowing amber eyes
  const mask = new THREE.Mesh(new THREE.SphereGeometry(0.145, 14, 12), goldArmor);
  mask.scale.set(0.92, 1.12, 0.96);
  mask.position.set(0, 0.78, 0.02);
  mask.castShadow = true;
  const nemesTop = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.24, 0.18, 10), lapisMat);
  nemesTop.position.set(0, 0.87, -0.02);
  const beard = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.018, 0.12, 6), goldArmor);
  beard.position.set(0, 0.63, 0.13);
  torso.add(mask, nemesTop, beard);

  for (const sx of [-1, 1]) {
    const flap = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.3, 0.18), lapisMat);
    flap.position.set(sx * 0.2, 0.72, 0.02);
    flap.rotation.z = sx * 0.28;
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.105, 0.036, 0.185), goldArmor);
    stripe.position.set(sx * 0.2, 0.74, 0.02);
    stripe.rotation.z = sx * 0.28;
    const eye = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.018, 0.02), glowMat);
    eye.position.set(sx * 0.052, 0.8, 0.145);
    torso.add(flap, stripe, eye);
  }

  // Broad domed bronze pauldrons + heavy articulated mechanical arms with elbow joints
  const makeArm = (sx: number): { arm: THREE.Group; elbow: THREE.Group } => {
    const arm = new THREE.Group();
    arm.position.set(sx * 0.34, 0.56, 0);
    arm.rotation.x = -0.18;
    const pauldron = new THREE.Mesh(new THREE.SphereGeometry(0.145, 12, 10), goldArmor);
    pauldron.scale.set(1.05, 0.85, 1.05);
    pauldron.castShadow = true;
    const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.072, 0.24, 10), goldArmor);
    upper.position.y = -0.16;
    const elbow = new THREE.Group();
    elbow.position.y = -0.3;
    elbow.rotation.x = -0.16;
    const elbowBall = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 8), darkJoint);
    const forearm = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.095, 0.24, 10), goldArmor);
    forearm.position.y = -0.14;
    forearm.castShadow = true;
    const fist = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.11, 0.11), darkJoint);
    fist.position.y = -0.28;
    elbow.add(elbowBall, forearm, fist);
    arm.add(pauldron, upper, elbow);
    return { arm, elbow };
  };
  const lArm = makeArm(-1);
  const rArm = makeArm(1);
  torso.add(lArm.arm, rArm.arm);

  normalizeProceduralActor(root, ENEMY_HEIGHT * 1.06);

  if (glowTex) {
    const addFlare = (x: number, y: number, z: number, color: number, s: number) => {
      const sp = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: glowTex,
          color,
          transparent: true,
          opacity: 0.9,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        }),
      );
      sp.position.set(x, y, z);
      sp.scale.set(s, s, 1);
      torso.add(sp);
      vfx.flares.push(sp);
    };
    addFlare(0, 0.44, 0.26, 0xffd058, 0.34);
    addFlare(-0.052, 0.8, 0.165, 0xffd862, 0.12);
    addFlare(0.052, 0.8, 0.165, 0xffd862, 0.12);
  }

  markOwned(root);
  return {
    root,
    rig: {
      torso,
      leftLeg: lLeg.leg,
      rightLeg: rLeg.leg,
      leftKnee: lLeg.knee,
      rightKnee: rLeg.knee,
      leftArm: lArm.arm,
      rightArm: rArm.arm,
      leftElbow: lArm.elbow,
      rightElbow: rArm.elbow,
      baseTorsoY: 0.6,
      baseLeftArmX: -0.18,
      baseRightArmX: -0.18,
      phase: Math.random() * Math.PI * 2,
    },
    vfx,
  };
}

/**
 * AAA Sculpted Articulated WWI Trench Soldier (both Guardians with volumetric flashlight cones and Allied Hero Scout).
 */
export function buildWwiSoldierVisual(
  style: 'wwi-infantry' | 'wwi-raider' | 'wwi-patrol' | 'wwi-scout',
  glowTex?: THREE.CanvasTexture,
): { root: THREE.Group; rig: ProceduralBipedRig; vfx: GuardianVfx } {
  const root = new THREE.Group();
  const vfx: GuardianVfx = { flares: [] };
  const metalBump = createBrushedMetalBump();
  const fabricBump = createFabricGrainBump();
  const faceTex = createPaintedFaceTexture('soldier');

  const isHero = style === 'wwi-scout';
  const coatHex =
    style === 'wwi-infantry'
      ? '#4b554e'
      : style === 'wwi-raider'
        ? '#564e39'
        : style === 'wwi-scout'
          ? '#8a7549'
          : '#726342';
  const coatTex = createWwiCoatTexture(coatHex);
  const pantsColor = style === 'wwi-infantry' ? 0x38403a : 0x4f442e;
  const helmetColor =
    style === 'wwi-infantry' ? 0x454c48 : style === 'wwi-raider' ? 0x66583b : 0x625e49;

  const coatMat = new THREE.MeshStandardMaterial({
    map: coatTex,
    bumpMap: fabricBump,
    bumpScale: 0.018,
    roughness: 0.86,
  });
  const sleeveMat = new THREE.MeshStandardMaterial({
    color: coatHex,
    bumpMap: fabricBump,
    bumpScale: 0.018,
    roughness: 0.86,
  });
  const pantsMat = new THREE.MeshStandardMaterial({
    color: pantsColor,
    bumpMap: fabricBump,
    bumpScale: 0.016,
    roughness: 0.9,
  });
  const faceMat = new THREE.MeshStandardMaterial({ map: faceTex, roughness: 0.76 });
  const leatherMat = new THREE.MeshStandardMaterial({
    color: 0x3c2614,
    bumpMap: fabricBump,
    bumpScale: 0.012,
    roughness: 0.62,
    metalness: 0.08,
  });
  const steelMat = new THREE.MeshStandardMaterial({
    color: helmetColor,
    bumpMap: metalBump,
    bumpScale: 0.022,
    roughness: 0.3,
    metalness: 0.8,
    envMapIntensity: 1.75,
  });
  const gunmetalMat = new THREE.MeshStandardMaterial({
    color: 0x333639,
    bumpMap: metalBump,
    bumpScale: 0.018,
    roughness: 0.28,
    metalness: 0.9,
    envMapIntensity: 1.8,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xd9af54,
    roughness: 0.26,
    metalness: 0.9,
    envMapIntensity: 1.8,
  });
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x5c361a, roughness: 0.7 });
  const packMat = new THREE.MeshStandardMaterial({
    color: 0x7d7052,
    bumpMap: fabricBump,
    bumpScale: 0.02,
    roughness: 0.92,
  });

  const makeLeg = (sx: number): { leg: THREE.Group; knee: THREE.Group } => {
    const leg = new THREE.Group();
    leg.position.set(sx * 0.12, 0.56, 0);
    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.084, 0.068, 0.26, 10), pantsMat);
    thigh.position.y = -0.13;
    thigh.castShadow = true;
    const knee = new THREE.Group();
    knee.position.y = -0.25;
    const puttee = new THREE.Mesh(new THREE.CylinderGeometry(0.066, 0.058, 0.18, 10), packMat);
    puttee.position.y = -0.09;
    const boot = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.14, 0.2), leatherMat);
    boot.position.set(0, -0.24, 0.03);
    boot.castShadow = true;
    knee.add(puttee, boot);
    leg.add(thigh, knee);
    return { leg, knee };
  };
  const lLeg = makeLeg(-1);
  const rLeg = makeLeg(1);
  root.add(lLeg.leg, rLeg.leg);

  const torso = new THREE.Group();
  torso.position.y = 0.56;
  root.add(torso);

  // Tapered sculpted greatcoat skirt + chest (rotated PI so painted front placket faces +Z)
  const coatSkirt = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.25, 0.32, 12), coatMat);
  coatSkirt.position.y = 0.02;
  coatSkirt.rotation.y = Math.PI;
  coatSkirt.castShadow = true;
  const chest = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.18, 0.44, 12), coatMat);
  chest.scale.set(1.06, 1, 0.72);
  chest.position.y = 0.34;
  chest.rotation.y = Math.PI;
  chest.castShadow = true;
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.028, 6, 16), sleeveMat);
  collar.rotation.x = Math.PI / 2;
  collar.position.y = 0.56;
  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.195, 0.205, 0.065, 14), leatherMat);
  belt.scale.set(1.06, 1, 0.76);
  belt.position.y = 0.17;
  const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.058, 0.03), brassMat);
  buckle.position.set(0, 0.17, 0.155);
  torso.add(coatSkirt, chest, collar, belt, buckle);

  for (const sx of [-0.11, 0.11]) {
    const pouch = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.088, 0.055), leatherMat);
    pouch.position.set(sx, 0.19, 0.145);
    const strap = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.42, 0.26), leatherMat);
    strap.position.set(sx * 0.9, 0.36, 0);
    const shoulderBoard = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.022, 0.055), brassMat);
    shoulderBoard.position.set(sx * 1.5, 0.56, 0);
    torso.add(pouch, strap, shoulderBoard);
  }

  // Canteen on hip + field pack + bedroll
  const canteen = new THREE.Mesh(new THREE.SphereGeometry(0.065, 10, 8), packMat);
  canteen.scale.set(0.7, 1.05, 0.9);
  canteen.position.set(0.21, 0.12, -0.02);
  const pack = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.32, 0.13), packMat);
  pack.position.set(0, 0.36, -0.17);
  pack.castShadow = true;
  torso.add(canteen, pack);
  if (style === 'wwi-patrol' || isHero) {
    const bedroll = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.36, 12), packMat);
    bedroll.rotation.z = Math.PI / 2;
    bedroll.position.set(0, 0.55, -0.16);
    torso.add(bedroll);
  }

  if (isHero) {
    // Glowing brass officer's trench lantern clipped to belt
    const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.045, 0.1, 8), brassMat);
    lamp.position.set(-0.2, 0.16, 0.1);
    const lampGlow = new THREE.Mesh(
      new THREE.SphereGeometry(0.032, 8, 8),
      new THREE.MeshBasicMaterial({ color: 0xffd875 }),
    );
    lampGlow.position.set(-0.2, 0.16, 0.14);
    torso.add(lamp, lampGlow);
  } else {
    // Chest-mounted brass WWI trench signal lamp casing
    const torchBox = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.11, 0.06), brassMat);
    torchBox.position.set(-0.11, 0.37, 0.16);
    const lens = new THREE.Mesh(
      new THREE.CircleGeometry(0.026, 12),
      new THREE.MeshBasicMaterial({ color: 0xfff2ba }),
    );
    lens.position.set(-0.11, 0.37, 0.193);
    torso.add(torchBox, lens);
  }

  // Painted Head + smooth sculpted LatheGeometry WWI steel helmet
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.13, 14, 12), faceMat);
  head.position.set(0, 0.7, 0);
  head.rotation.y = -Math.PI / 2;
  head.castShadow = true;
  torso.add(head);

  const helmKind =
    style === 'wwi-infantry' ? 'stahlhelm' : style === 'wwi-raider' ? 'raider' : 'brodie';
  const helmet = new THREE.Mesh(createWwiHelmetGeometry(helmKind), steelMat);
  helmet.position.set(0, 0.73, 0);
  helmet.castShadow = true;
  torso.add(helmet);

  if (style === 'wwi-raider') {
    // Gas-mask respirator + twin glass goggles + helmet spike
    const mask = new THREE.Mesh(new THREE.CylinderGeometry(0.118, 0.125, 0.12, 12), gunmetalMat);
    mask.position.set(0, 0.65, 0.02);
    const filter = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.045, 0.07, 10), steelMat);
    filter.rotation.x = Math.PI / 2;
    filter.position.set(0, 0.63, 0.13);
    const lensMat = new THREE.MeshBasicMaterial({ color: 0xffb84d });
    for (const sx of [-0.048, 0.048]) {
      const goggleRim = new THREE.Mesh(new THREE.TorusGeometry(0.03, 0.008, 6, 14), brassMat);
      goggleRim.position.set(sx, 0.7, 0.125);
      const lens = new THREE.Mesh(new THREE.CircleGeometry(0.025, 12), lensMat);
      lens.position.set(sx, 0.7, 0.128);
      torso.add(goggleRim, lens);
    }
    const spike = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.095, 8), gunmetalMat);
    spike.position.set(0, 0.9, 0);
    torso.add(mask, filter, spike);
  }

  // Multi-jointed articulated arms (upper arm + elbow pivot + forearm/glove/weapons)
  const makeWwiArm = (sx: number): { arm: THREE.Group; elbow: THREE.Group } => {
    const arm = new THREE.Group();
    arm.position.set(sx * 0.24, 0.5, 0);
    const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.064, 0.058, 0.22, 10), sleeveMat);
    upper.position.y = -0.1;
    upper.castShadow = true;
    const elbow = new THREE.Group();
    elbow.position.y = -0.21;
    const forearm = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.05, 0.21, 10), sleeveMat);
    forearm.position.y = -0.1;
    forearm.castShadow = true;
    const glove = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 8), leatherMat);
    glove.position.y = -0.21;
    elbow.add(forearm, glove);
    arm.add(upper, elbow);
    return { arm, elbow };
  };
  const lArm = makeWwiArm(-1);
  const rArm = makeWwiArm(1);

  let baseLeftArmX = 0;
  let baseRightArmX = 0;

  if (style === 'wwi-infantry' || isHero) {
    baseRightArmX = -0.58;
    baseLeftArmX = -0.44;
    rArm.arm.rotation.x = baseRightArmX;
    lArm.arm.rotation.x = baseLeftArmX;
    rArm.elbow.rotation.x = -0.24;
    lArm.elbow.rotation.x = -0.22;

    const stock = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.068, 0.74), woodMat);
    stock.position.set(-0.04, -0.19, 0.26);
    stock.castShadow = true;
    const receiver = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.05, 0.2), gunmetalMat);
    receiver.position.set(-0.04, -0.165, 0.36);
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.017, 0.52, 10), gunmetalMat);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(-0.04, -0.165, 0.78);
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.03, 8), brassMat);
    band.rotation.x = Math.PI / 2;
    band.position.set(-0.04, -0.165, 0.62);
    rArm.elbow.add(stock, receiver, barrel, band);
    if (style === 'wwi-infantry') {
      const bayonet = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.024, 0.26), gunmetalMat);
      bayonet.position.set(-0.04, -0.19, 1.06);
      rArm.elbow.add(bayonet);
    }
  } else if (style === 'wwi-raider') {
    baseRightArmX = -0.44;
    baseLeftArmX = -0.34;
    rArm.arm.rotation.x = baseRightArmX;
    lArm.arm.rotation.x = baseLeftArmX;
    rArm.elbow.rotation.x = -0.22;
    lArm.elbow.rotation.x = -0.2;
    const club = new THREE.Mesh(new THREE.CylinderGeometry(0.054, 0.024, 0.5, 10), woodMat);
    club.rotation.x = Math.PI / 2;
    club.position.set(0, -0.2, 0.24);
    club.castShadow = true;
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const stud = new THREE.Mesh(new THREE.ConeGeometry(0.015, 0.058, 5), gunmetalMat);
      stud.position.set(Math.cos(a) * 0.056, -0.2 + Math.sin(a) * 0.056, 0.4);
      stud.rotation.z = a - Math.PI / 2;
      rArm.elbow.add(stud);
    }
    const knife = new THREE.Mesh(createCurvedDaggerGeometry(), gunmetalMat);
    knife.rotation.x = Math.PI / 2;
    knife.position.set(-0.015, -0.21, 0.06);
    rArm.elbow.add(club);
    lArm.elbow.add(knife);
  } else {
    const satchel = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.2, 0.22), packMat);
    satchel.position.set(-0.22, 0.14, 0.04);
    const redMat = new THREE.MeshStandardMaterial({ color: 0xb82420, roughness: 0.7 });
    const crossH = new THREE.Mesh(new THREE.BoxGeometry(0.125, 0.04, 0.1), redMat);
    crossH.position.set(-0.22, 0.14, 0.04);
    const crossV = new THREE.Mesh(new THREE.BoxGeometry(0.125, 0.1, 0.04), redMat);
    crossV.position.set(-0.22, 0.14, 0.04);
    torso.add(satchel, crossH, crossV);
  }

  torso.add(lArm.arm, rArm.arm);

  normalizeProceduralActor(root, isHero ? HERO_HEIGHT : ENEMY_HEIGHT);

  // Attach volumetric sweeping flashlight beam + HDR lens flare AFTER height normalization!
  if (!isHero) {
    const beamPivot = new THREE.Group();
    beamPivot.position.set(-0.11, 0.37, 0.2);
    beamPivot.rotation.x = 0.22;
    const beamLen = 2.4;
    const beamMesh = new THREE.Mesh(
      new THREE.ConeGeometry(0.46, beamLen, 16, 1, true),
      new THREE.MeshBasicMaterial({
        map: createFlashlightBeamTexture(),
        color: 0xffe4a8,
        transparent: true,
        opacity: 0.38,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    beamMesh.rotation.x = -Math.PI / 2;
    beamMesh.position.z = beamLen / 2;
    beamPivot.add(beamMesh);
    torso.add(beamPivot);
    vfx.flashlight = beamPivot;

    if (glowTex) {
      const lampFlare = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: glowTex,
          color: 0xffd678,
          transparent: true,
          opacity: 0.85,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        }),
      );
      lampFlare.position.set(-0.11, 0.37, 0.22);
      lampFlare.scale.set(0.22, 0.22, 1);
      torso.add(lampFlare);
      vfx.flares.push(lampFlare);

      if (style === 'wwi-raider') {
        for (const sx of [-0.048, 0.048]) {
          const gFlare = new THREE.Sprite(
            new THREE.SpriteMaterial({
              map: glowTex,
              color: 0xffa030,
              transparent: true,
              opacity: 0.72,
              blending: THREE.AdditiveBlending,
              depthWrite: false,
            }),
          );
          gFlare.position.set(sx, 0.7, 0.15);
          gFlare.scale.set(0.11, 0.11, 1);
          torso.add(gFlare);
          vfx.flares.push(gFlare);
        }
      }
    }
  }

  markOwned(root);
  return {
    root,
    rig: {
      torso,
      leftLeg: lLeg.leg,
      rightLeg: rLeg.leg,
      leftKnee: lLeg.knee,
      rightKnee: rLeg.knee,
      leftArm: lArm.arm,
      rightArm: rArm.arm,
      leftElbow: lArm.elbow,
      rightElbow: rArm.elbow,
      baseTorsoY: 0.56,
      baseLeftArmX,
      baseRightArmX,
      phase: Math.random() * Math.PI * 2,
    },
    vfx,
  };
}

/**
 * AAA Sculpted Articulated Alexandria Scholar Hero (matching alexandria/board/hero.png:
 * pleated ivory & royal-blue embroidered chiton, painted bearded scholar, leather satchel, scroll & gilded tome).
 */
export function buildAlexandriaScholarHeroVisual(): { root: THREE.Group; rig: ProceduralBipedRig } {
  const root = new THREE.Group();
  const fabricBump = createFabricGrainBump();
  const robeTex = createScholarRobeTexture();
  const faceTex = createPaintedFaceTexture('scholar');

  const ivoryRobeMat = new THREE.MeshStandardMaterial({
    map: robeTex,
    bumpMap: fabricBump,
    bumpScale: 0.018,
    roughness: 0.84,
  });
  const ivorySleeveMat = new THREE.MeshStandardMaterial({
    color: 0xe6dcc4,
    bumpMap: fabricBump,
    bumpScale: 0.018,
    roughness: 0.84,
  });
  const blueTrimMat = new THREE.MeshStandardMaterial({
    color: 0x1d4e94,
    bumpMap: fabricBump,
    bumpScale: 0.016,
    roughness: 0.76,
  });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xc9946c, roughness: 0.74 });
  const faceMat = new THREE.MeshStandardMaterial({ map: faceTex, roughness: 0.74 });
  const hairMat = new THREE.MeshStandardMaterial({ color: 0x3b2616, roughness: 0.88 });
  const leatherMat = new THREE.MeshStandardMaterial({ color: 0x5c381c, roughness: 0.72 });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xe8bd58,
    roughness: 0.28,
    metalness: 0.88,
    envMapIntensity: 1.7,
  });
  const papyrusMat = new THREE.MeshStandardMaterial({ color: 0xe2cc9a, roughness: 0.86 });

  const makeLeg = (sx: number): { leg: THREE.Group; knee: THREE.Group } => {
    const leg = new THREE.Group();
    leg.position.set(sx * 0.11, 0.54, 0);
    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.064, 0.22, 10), skinMat);
    thigh.position.y = -0.11;
    const knee = new THREE.Group();
    knee.position.y = -0.22;
    const shin = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.052, 0.2, 10), skinMat);
    shin.position.y = -0.1;
    const sandal = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.07, 0.18), leatherMat);
    sandal.position.set(0, -0.23, 0.03);
    knee.add(shin, sandal);
    leg.add(thigh, knee);
    return { leg, knee };
  };
  const lLeg = makeLeg(-1);
  const rLeg = makeLeg(1);
  root.add(lLeg.leg, rLeg.leg);

  const torso = new THREE.Group();
  torso.position.y = 0.54;
  root.add(torso);

  // Flowing pleated ivory chiton tunic + royal-blue scholar sash & gold brooches
  const tunic = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.25, 0.42, 14), ivoryRobeMat);
  tunic.position.y = 0.04;
  tunic.castShadow = true;
  const trimRing = new THREE.Mesh(new THREE.TorusGeometry(0.245, 0.018, 6, 22), blueTrimMat);
  trimRing.rotation.x = Math.PI / 2;
  trimRing.position.y = -0.15;
  const chest = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.18, 0.36, 12), ivorySleeveMat);
  chest.scale.set(1.06, 1, 0.78);
  chest.position.y = 0.38;
  chest.castShadow = true;
  const drape = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.052, 8, 20), blueTrimMat);
  drape.rotation.x = Math.PI / 2 + 0.32;
  drape.position.set(0, 0.48, 0.02);
  const sashDrop = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.52, 0.04), blueTrimMat);
  sashDrop.position.set(0.06, 0.14, 0.18);
  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.195, 0.2, 0.055, 14), leatherMat);
  belt.position.y = 0.21;
  const brooch = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, 0.02, 12), goldMat);
  brooch.rotation.x = Math.PI / 2;
  brooch.position.set(0, 0.32, 0.18);
  const satchel = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.18, 0.16), leatherMat);
  satchel.position.set(-0.22, 0.18, 0.04);
  torso.add(tunic, trimRing, chest, drape, sashDrop, belt, brooch, satchel);

  // Painted bearded Alexandrian Scholar head with sculpted wavy hair
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.135, 14, 12), faceMat);
  head.position.set(0, 0.72, 0);
  head.rotation.y = -Math.PI / 2;
  head.castShadow = true;
  const hair = new THREE.Mesh(
    new THREE.SphereGeometry(0.148, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.62),
    hairMat,
  );
  hair.position.set(0, 0.735, -0.015);
  const beard = new THREE.Mesh(new THREE.SphereGeometry(0.095, 10, 8), hairMat);
  beard.scale.set(0.95, 0.9, 0.85);
  beard.position.set(0, 0.635, 0.07);
  torso.add(head, hair, beard);

  // Multi-jointed right arm holding rolled ancient papyrus scroll; left arm carrying gilded codex tome
  const rightArm = new THREE.Group();
  rightArm.position.set(0.24, 0.5, 0);
  rightArm.rotation.x = -0.25;
  const rSleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.066, 0.056, 0.2, 10), ivorySleeveMat);
  rSleeve.position.y = -0.1;
  const rightElbow = new THREE.Group();
  rightElbow.position.y = -0.2;
  rightElbow.rotation.x = -0.18;
  const rForearm = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.046, 0.22, 10), leatherMat);
  rForearm.position.y = -0.1;
  const scroll = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.34, 12), papyrusMat);
  scroll.rotation.x = Math.PI / 2;
  scroll.position.set(0, -0.2, 0.08);
  scroll.castShadow = true;
  rightElbow.add(rForearm, scroll);
  rightArm.add(rSleeve, rightElbow);

  const leftArm = new THREE.Group();
  leftArm.position.set(-0.24, 0.5, 0);
  leftArm.rotation.x = -0.25;
  const lSleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.066, 0.056, 0.2, 10), ivorySleeveMat);
  lSleeve.position.y = -0.1;
  const leftElbow = new THREE.Group();
  leftElbow.position.y = -0.2;
  leftElbow.rotation.x = -0.18;
  const lForearm = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.046, 0.22, 10), leatherMat);
  lForearm.position.y = -0.1;
  const tome = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.24, 0.19), leatherMat);
  tome.position.set(-0.04, -0.17, 0.06);
  tome.castShadow = true;
  const tomeSpine = new THREE.Mesh(new THREE.BoxGeometry(0.076, 0.22, 0.03), goldMat);
  tomeSpine.position.set(-0.04, -0.17, 0.14);
  leftElbow.add(lForearm, tome, tomeSpine);
  leftArm.add(lSleeve, leftElbow);

  torso.add(leftArm, rightArm);

  normalizeProceduralActor(root, HERO_HEIGHT);
  markOwned(root);
  return {
    root,
    rig: {
      torso,
      leftLeg: lLeg.leg,
      rightLeg: rLeg.leg,
      leftKnee: lLeg.knee,
      rightKnee: rLeg.knee,
      leftArm,
      rightArm,
      leftElbow,
      rightElbow,
      baseTorsoY: 0.54,
      baseLeftArmX: -0.25,
      baseRightArmX: -0.25,
      phase: 0,
    },
  };
}
