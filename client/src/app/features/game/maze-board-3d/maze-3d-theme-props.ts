import * as THREE from 'three';
import { MazeTheme } from '../../../core/assets/sprite.types';
import { Position } from '../../../shared/models';
import { ENEMY_HEIGHT, ThemePalette3D, gridToWorld } from './maze-3d.utils';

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
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  phase: number;
}

export interface ThemeEnemyBlueprint {
  /** Model key to load from MODEL_PATHS, or 'procedural-wwi' for bespoke WWI soldiers. */
  modelKey: 'spartan' | 'mummy' | 'skeleton' | 'rogue' | 'knight' | 'procedural-wwi';
  /** Optional subtle color multiplier applied to cloned GLTF materials. */
  tintHex?: number;
  /** Optional metallic / roughness override for bronze statues or armored guards. */
  metalnessBoost?: number;
  roughnessOverride?: number;
  /** Subtle scale tweak (e.g., broader silhouette for the Greek Minotaur). */
  scaleMultiplier?: [number, number, number];
  /** Ground accent ring tint for immediate enemy readability. */
  auraHex: number;
  /** Archetype key controlling theme-matched headgear, weapons, and shields. */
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
  /** Optional GLTF child node names to hide (e.g., crossbows on hooded rogue). */
  hideNodes?: readonly string[];
}

/** Theme-matched enemy roster corresponding to each theme's 2D board sprites. */
export const THEME_ENEMY_BLUEPRINTS: Record<
  MazeTheme,
  Record<EnemyVariant, ThemeEnemyBlueprint>
> = {
  pharaonic: {
    minion: {
      modelKey: 'spartan',
      tintHex: 0xffd27a,
      metalnessBoost: 0.32,
      auraHex: 0xf4b942,
      style: 'pharaonic-guard',
    },
    warrior: {
      modelKey: 'mummy',
      tintHex: 0xe8dcc2,
      auraHex: 0xff6e40,
      style: 'pharaonic-mummy',
    },
    mage: {
      modelKey: 'skeleton',
      tintHex: 0x36343a,
      metalnessBoost: 0.25,
      auraHex: 0x35d4c8,
      style: 'pharaonic-anubis',
    },
  },
  alexandria: {
    minion: {
      modelKey: 'spartan',
      tintHex: 0xd4def2,
      metalnessBoost: 0.22,
      auraHex: 0x3f88f5,
      style: 'alexandria-hoplite',
    },
    warrior: {
      modelKey: 'rogue',
      tintHex: 0xd6b48a,
      auraHex: 0xe6643c,
      style: 'alexandria-raider',
      hideNodes: ['1H_Crossbow', '2H_Crossbow', 'Throwable'],
    },
    mage: {
      modelKey: 'knight',
      tintHex: 0xe5b858,
      metalnessBoost: 0.72,
      roughnessOverride: 0.34,
      scaleMultiplier: [1.08, 1.05, 1.08],
      auraHex: 0xffb838,
      style: 'alexandria-automaton',
      hideNodes: ['Skeleton_Warrior_Helmet'],
    },
  },
  greek: {
    minion: {
      modelKey: 'spartan',
      tintHex: 0xffc6aa,
      metalnessBoost: 0.24,
      auraHex: 0xd9382e,
      style: 'greek-spartan',
    },
    warrior: {
      modelKey: 'mummy',
      tintHex: 0x6e4228,
      scaleMultiplier: [1.22, 1.1, 1.18],
      auraHex: 0xc94226,
      style: 'greek-minotaur',
    },
    mage: {
      modelKey: 'skeleton',
      tintHex: 0xc4d4e0,
      auraHex: 0x4ca8e8,
      style: 'greek-archer',
    },
  },
  wwi: {
    minion: {
      modelKey: 'procedural-wwi',
      auraHex: 0xc95238,
      style: 'wwi-infantry',
    },
    warrior: {
      modelKey: 'procedural-wwi',
      auraHex: 0xe07c2e,
      style: 'wwi-raider',
    },
    mage: {
      modelKey: 'procedural-wwi',
      auraHex: 0x8ea852,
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

    // Degree ticks
    for (let i = 0; i < 36; i++) {
      const a = (i / 36) * Math.PI * 2;
      const inner = i % 3 === 0 ? 96 : 104;
      ctx.lineWidth = i % 9 === 0 ? 3.5 : 1.8;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * inner, cx + Math.sin(a) * inner);
      ctx.lineTo(cx + Math.cos(a) * 112, cx + Math.sin(a) * 112);
      ctx.stroke();
    }

    // 8-point brass & dark-iron star rose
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

    // Cardinal letters
    ctx.fillStyle = '#24180c';
    ctx.font = 'bold 28px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('N', cx, 38);
    ctx.fillText('S', cx, size - 38);
    ctx.fillText('E', size - 36, cx + 2);
    ctx.fillText('W', 36, cx + 2);

    // Gilded magnetic needle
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

/**
 * Builds a theme-matched 3D collectible artifact:
 * - pharaonic: Sacred turquoise-and-lapis golden scarab
 * - alexandria: Brilliant-cut royal sapphire in Ptolemaic gold astrolabe filigree
 * - greek: Sacred hexagonal emerald crystal hovering above a carved marble Greek-key plinth
 * - wwi: Brushed-brass officer's pocket compass with glass dome & vintage ivory dial
 */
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
    roughness: 0.26,
    metalness: 0.88,
  });

  let glowColor = 0x3ef2ff;
  let orbitRing: THREE.Object3D;

  if (theme === 'pharaonic') {
    glowColor = 0x38f0e4;

    // Sacred Lapis & Turquoise Golden Scarab Beetle
    const turquoiseMat = new THREE.MeshPhysicalMaterial({
      color: 0x16b8c4,
      emissive: 0x064c56,
      emissiveIntensity: 0.65,
      roughness: 0.12,
      metalness: 0.2,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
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

    // Oval domed elytra (shell) tilted slightly upward so the turquoise-lapis wings shine in 3rd-person
    const scarabBody = new THREE.Group();
    scarabBody.rotation.x = 0.68;

    const shell = new THREE.Mesh(new THREE.SphereGeometry(0.24, 16, 12), turquoiseMat);
    shell.scale.set(0.84, 1.18, 0.52);
    shell.castShadow = true;
    scarabBody.add(shell);

    // Lapis thorax dome at upper half of the scarab
    const thorax = new THREE.Mesh(new THREE.SphereGeometry(0.18, 14, 10), lapisMat);
    thorax.scale.set(0.95, 0.62, 0.6);
    thorax.position.set(0, 0.17, 0.04);
    scarabBody.add(thorax);

    // Sculpted gold collar & vertical center wing-case seam
    const seam = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.34, 0.14), goldMat);
    seam.position.set(0, -0.05, 0.06);
    scarabBody.add(seam);

    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.022, 8, 20), goldMat);
    collar.scale.set(1.0, 0.58, 1.0);
    collar.position.set(0, 0.11, 0.06);
    scarabBody.add(collar);

    const frame = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.024, 8, 24), goldMat);
    frame.scale.set(0.86, 1.18, 1.0);
    scarabBody.add(frame);

    // Tiny lapis head + golden mandibles
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.085, 10, 8), lapisMat);
    head.position.set(0, 0.28, 0.02);
    scarabBody.add(head);

    for (const sx of [-1, 1]) {
      const horn = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.09, 6), goldMat);
      horn.position.set(sx * 0.05, 0.35, 0.03);
      horn.rotation.z = -sx * 0.35;
      scarabBody.add(horn);

      // 3 articulated golden scarab legs per side
      for (let legIdx = 0; legIdx < 3; legIdx++) {
        const yOff = 0.14 - legIdx * 0.14;
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.012, 0.2, 6), goldMat);
        leg.position.set(sx * 0.25, yOff, -0.01);
        leg.rotation.z = sx * (0.95 - legIdx * 0.35);
        scarabBody.add(leg);
      }
    }

    crystalGroup.add(scarabBody);

    // Subtle golden sun-disc orbit band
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

    // Sacred Hexagonal Emerald Prism on a carved marble Greek-key pedestal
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

    // Miniature carved marble Greek-key stepped plinth underneath the emerald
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

    // Subtle laurel-gold orbit ring around the emerald prism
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

    // Brushed-Brass WWI Officer's Pocket Compass
    const brassMat = new THREE.MeshStandardMaterial({
      color: 0xc99c4a,
      roughness: 0.28,
      metalness: 0.88,
    });
    const darkBrassMat = new THREE.MeshStandardMaterial({
      color: 0x6e5224,
      roughness: 0.42,
      metalness: 0.82,
    });

    const compassHolder = new THREE.Group();
    compassHolder.rotation.x = 0.92;

    // Heavy machined brass drum casing
    const casing = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.08, 28), brassMat);
    casing.rotation.x = Math.PI / 2;
    casing.castShadow = true;
    compassHolder.add(casing);

    // Stepped front & rear brass bezel rings
    for (const sz of [-0.04, 0.04]) {
      const bezel = new THREE.Mesh(new THREE.TorusGeometry(0.25, 0.025, 8, 28), brassMat);
      bezel.position.z = sz;
      compassHolder.add(bezel);
    }

    // Printed vintage ivory compass dial on both sides so it reads cleanly from 360 degrees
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

    // Subtle glass crystal sheen covering the front dial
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

    // Top winding crown + brass lanyard loop
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.042, 0.06, 10), darkBrassMat);
    crown.position.y = 0.285;
    const bailRing = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.018, 8, 20), brassMat);
    bailRing.position.y = 0.36;
    compassHolder.add(crown, bailRing);

    crystalGroup.add(compassHolder);

    // Thin subtle brass sheen ring (much dimmer than fantasy themes)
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
    // Alexandria: Royal Brilliant-Cut Oval Sapphire in Ptolemaic Gold Astrolabe Filigree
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

    // Twin Ptolemaic brass astrolabe orbit rings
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

  // Keep shared geometries un-disposed by clearing only individual mesh flags if needed:
  // disposeGroup already guards against sharedGemGeo & sharedGemRingGeo!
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

        // Pharaonic carved lotus motif on middle stone course!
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

/**
 * Builds a theme-matched 3D well/hole trap directly aligned with each theme's 2D art:
 * - pharaonic: Lotus-carved golden sandstone well with dark oasis water
 * - alexandria: Weathered limestone cistern with mossy tufts & coiled spare rope
 * - greek: White Pentelic marble well with square-capital posts & Aegean water
 * - wwi: Muddy cobblestone sump well with puddle apron, A-frame braces, iron crank & tin pails
 */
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

  // Outer carved masonry cylinder + wet inner shaft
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

  // 12 individual carved coping stones around rim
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

  // Base footing stones
  const footGeo = new THREE.BoxGeometry(0.24, 0.07, 0.16);
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 + 0.15;
    const foot = new THREE.Mesh(footGeo, copingMat);
    foot.position.set(Math.cos(a) * 0.66, 0.035, Math.sin(a) * 0.66);
    foot.rotation.y = -a + Math.PI / 2;
    foot.receiveShadow = true;
    group.add(foot);
  }

  // Theme-specific ground accents around the well base
  if (theme === 'wwi') {
    // Muddy rainwater puddle apron surrounding the trench well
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

    // Spare galvanized steel pail sitting beside the trench well
    const sparePail = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.095, 0.21, 12), ironMat);
    sparePail.position.set(0.62, 0.11, 0.56);
    sparePail.castShadow = true;
    group.add(sparePail);
  } else if (theme === 'alexandria' || theme === 'greek') {
    // Mossy tufts at base stones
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
      // Coiled hemp rope resting beside the Alexandria library well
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

  // Water surface inside shaft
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

  // Windlass timber frame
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
      // Sculpted square timber/marble post cap
      const cap = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.06, 0.15), copingMat);
      cap.position.set(sx, 1.4, 0);
      group.add(cap);
    } else if (theme === 'wwi') {
      // Diagonal trench timber A-frame braces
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
    // Iron side crank handle on right end of WWI windlass
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.24, 0.03), ironMat);
    arm.position.set(0.67, 1.22, 0);
    const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.14, 8), woodMat);
    grip.rotation.z = Math.PI / 2;
    grip.position.set(0.75, 1.11, 0);
    group.add(arm, grip);
  }

  // Coiled rope on axle + hanging rope + bucket (galvanized metal for WWI, banded wood otherwise)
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
      // Dark iron riveted trench tunnel hatch opening into a deep subterranean shaft
      const shaft = ctx.createRadialGradient(cx, cx, 12, cx, cx, cx);
      shaft.addColorStop(0, '#040504');
      shaft.addColorStop(0.58, '#0c100c');
      shaft.addColorStop(0.76, '#2a2c29');
      shaft.addColorStop(0.92, '#494c47');
      shaft.addColorStop(1, '#222421');
      ctx.fillStyle = shaft;
      ctx.fillRect(0, 0, size, size);

      // Subtle iron ladder rungs descending into tunnel
      ctx.fillStyle = '#3f423c';
      ctx.fillRect(cx - 32, cx - 55, 6, 110);
      ctx.fillRect(cx + 26, cx - 55, 6, 110);
      for (let y = -40; y <= 40; y += 22) {
        ctx.fillRect(cx - 28, cx + y, 56, 5);
      }

      // Riveted steel collar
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
      // Eye of Horus & Sun Cartouche teleport seal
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

      // Stylized Eye of Horus in center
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

      // Hieroglyphic perimeter ticks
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
      // Ptolemaic Star-Chart / Astrolabe Zodiac Dial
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

      // 12 zodiac spokes
      ctx.lineWidth = 2;
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a) * 54, cx + Math.sin(a) * 54);
        ctx.lineTo(cx + Math.cos(a) * 112, cx + Math.sin(a) * 112);
        ctx.stroke();
      }

      // Glowing celestial star inside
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
      // Greek Marble Meander & Laurel Oracle Mosaic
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

      // Dotted meander border
      ctx.strokeStyle = gold;
      ctx.setLineDash([12, 8]);
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(cx, cx, 94, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      // Glowing Oracle swirl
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

/**
 * Builds a theme-matched 3D teleport / loophole gateway:
 * - pharaonic: Eye-of-Horus floor seal + 4 mini gilded-tip sandstone obelisks + swirling glyph ring
 * - alexandria: Ptolemaic star-chart dial + twin counter-rotating brass astrolabe armillary rings
 * - greek: Carved marble meander seal + 4 short broken Doric column stumps + Oracle cyan mist
 * - wwi: Sandbagged riveted-iron underground trench tunnel hatch + barbed-wire stakes + field signal lantern
 */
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
    // Heavy steel tunnel collar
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

    // Burlap sandbags ringed around the diagonal edges (leaving N/S/E/W walkways open)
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

    // Wooden dugout posts + warm tactical field signal lantern beacon on one corner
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

    // Subtle green-amber tactical pulse ring on the hatch rim so players instantly read it as a teleport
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

    // 4 mini gilded-tip sandstone obelisk corner markers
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

    // Twin tilted counter-rotating Ptolemaic brass astrolabe armillary rings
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
    // Greek: Marble Oracle Rift framed by 4 short broken fluted Doric column stumps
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
// 4. THEME-MATCHED NPCs (ENEMY CUSTOMIZATIONS & ARTICULATED WWI SOLDIERS)
// ============================================================================

/**
 * Clones materials on a rigged enemy GLTF so per-theme color/metalness styling never
 * mutates the cached model, then attaches bespoke theme headgear/weapons/shields.
 */
export function applyThemeEnemyStyling(
  actorGroup: THREE.Group,
  modelRoot: THREE.Object3D,
  blueprint: ThemeEnemyBlueprint,
): void {
  if (blueprint.scaleMultiplier) {
    const [sx, sy, sz] = blueprint.scaleMultiplier;
    modelRoot.scale.multiply(new THREE.Vector3(sx, sy, sz));
  }

  // Clone mesh materials safely so each theme's tint/metallic finish stays isolated.
  if (
    blueprint.tintHex !== undefined ||
    blueprint.metalnessBoost !== undefined ||
    blueprint.roughnessOverride !== undefined
  ) {
    const tint = blueprint.tintHex !== undefined ? new THREE.Color(blueprint.tintHex) : null;
    modelRoot.traverse((obj) => {
      if (!(obj instanceof THREE.Mesh) || !obj.material) return;
      const cloneMat = (m: THREE.Material): THREE.Material => {
        const cloned = m.clone();
        if (cloned instanceof THREE.MeshStandardMaterial) {
          if (tint) cloned.color.multiply(tint);
          if (blueprint.metalnessBoost !== undefined) {
            cloned.metalness = Math.min(0.95, Math.max(cloned.metalness, blueprint.metalnessBoost));
          }
          if (blueprint.roughnessOverride !== undefined) {
            cloned.roughness = blueprint.roughnessOverride;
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

  // Measure normalized height so headgear/weapons attach accurately regardless of GLTF origin.
  actorGroup.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(modelRoot);
  const h = Math.max(1.1, box.max.y - box.min.y);

  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xeec258,
    roughness: 0.26,
    metalness: 0.88,
  });
  const lapisMat = new THREE.MeshStandardMaterial({
    color: 0x1b468c,
    roughness: 0.38,
    metalness: 0.35,
  });
  const crimsonMat = new THREE.MeshStandardMaterial({
    color: 0xa81f1b,
    roughness: 0.65,
    metalness: 0.1,
  });
  const darkBronzeMat = new THREE.MeshStandardMaterial({
    color: 0x3b2c1e,
    roughness: 0.45,
    metalness: 0.72,
  });

  const adornments = new THREE.Group();

  switch (blueprint.style) {
    case 'pharaonic-guard': {
      // Golden Uraeus crest & lapis-gold Egyptian collar + spear shaft
      const crest = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.2, 0.24), goldMat);
      crest.position.set(0, h + 0.04, 0);
      const collar = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.045, 6, 16), lapisMat);
      collar.rotation.x = Math.PI / 2;
      collar.position.set(0, h * 0.74, 0.02);
      adornments.add(crest, collar);
      break;
    }
    case 'pharaonic-mummy': {
      // Golden pharaonic collar & brow uraeus medallion
      const collar = new THREE.Mesh(new THREE.TorusGeometry(0.21, 0.042, 6, 16), goldMat);
      collar.rotation.x = Math.PI / 2;
      collar.position.set(0, h * 0.75, 0.02);
      const brow = new THREE.Mesh(new THREE.OctahedronGeometry(0.055, 0), goldMat);
      brow.position.set(0, h * 0.94, 0.17);
      adornments.add(collar, brow);
      break;
    }
    case 'pharaonic-anubis': {
      // Sculpted obsidian Anubis jackal head with tall pointed ears, gold-lapis Nemes & Ankh staff
      const obsidianMat = new THREE.MeshStandardMaterial({
        color: 0x1b1a1f,
        roughness: 0.42,
        metalness: 0.35,
      });
      const snout = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.24, 6), obsidianMat);
      snout.rotation.x = Math.PI / 2;
      snout.position.set(0, h * 0.89, 0.2);

      // Tall pointed jackal ears
      for (const sx of [-0.09, 0.09]) {
        const ear = new THREE.Mesh(new THREE.ConeGeometry(0.048, 0.28, 5), obsidianMat);
        ear.position.set(sx, h + 0.09, 0.01);
        ear.rotation.z = -sx * 1.1;
        const innerEar = new THREE.Mesh(new THREE.ConeGeometry(0.024, 0.2, 5), goldMat);
        innerEar.position.set(sx, h + 0.08, 0.03);
        innerEar.rotation.z = -sx * 1.1;
        adornments.add(ear, innerEar);
      }

      // Striped Nemes side flaps framing the shoulders
      for (const sx of [-0.18, 0.18]) {
        const flap = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.32, 0.16), lapisMat);
        flap.position.set(sx, h * 0.8, 0.02);
        flap.rotation.z = sx * 0.65;
        const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.096, 0.04, 0.165), goldMat);
        stripe.position.set(sx, h * 0.82, 0.02);
        stripe.rotation.z = sx * 0.65;
        adornments.add(flap, stripe);
      }

      // Glowing golden jackal eyes
      const eyeMat = new THREE.MeshBasicMaterial({ color: 0xffd24d });
      for (const sx of [-0.055, 0.055]) {
        const eye = new THREE.Mesh(new THREE.SphereGeometry(0.02, 6, 6), eyeMat);
        eye.position.set(sx, h * 0.91, 0.15);
        adornments.add(eye);
      }

      // Golden Ankh staff held vertically beside the right hand
      const staff = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 1.48, 8), goldMat);
      staff.position.set(0.38, 0.78, 0.18);
      const crossbar = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.036, 0.036), goldMat);
      crossbar.position.set(0.38, 1.38, 0.18);
      const loop = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.024, 8, 18), goldMat);
      loop.scale.set(0.82, 1.15, 1);
      loop.position.set(0.38, 1.5, 0.18);
      adornments.add(snout, staff, crossbar, loop);
      break;
    }
    case 'alexandria-hoplite': {
      // Royal cobalt-blue Macedonian helmet crest & gilded shoulder cape
      const plume = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.22, 0.3), lapisMat);
      plume.position.set(0, h + 0.05, -0.02);
      const cape = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.72, 0.05), lapisMat);
      cape.position.set(0, h * 0.48, -0.2);
      cape.rotation.x = 0.14;
      adornments.add(plume, cape);
      break;
    }
    case 'alexandria-raider': {
      // KayKit hooded rogue already has a sculpted hood, cloak, and dual daggers;
      // rely on the desert-sand material tint so nothing floats off its animated upper body.
      break;
    }
    case 'alexandria-automaton': {
      // Gleaming Golden Pharaoh Automaton: Nemes crown, broad bronze pauldrons & glowing amber eyes
      const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.26, 0.24, 8), goldMat);
      crown.position.set(0, h * 0.93, -0.02);
      for (const sx of [-0.21, 0.21]) {
        const flap = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.3, 0.18), lapisMat);
        flap.position.set(sx, h * 0.82, 0.02);
        flap.rotation.z = sx * 0.55;
        const pauldron = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), goldMat);
        pauldron.position.set(sx * 1.45, h * 0.73, 0);
        adornments.add(flap, pauldron);
      }
      const visor = new THREE.Mesh(
        new THREE.BoxGeometry(0.16, 0.036, 0.04),
        new THREE.MeshBasicMaterial({ color: 0xffe066 }),
      );
      visor.position.set(0, h * 0.88, 0.17);
      adornments.add(crown, visor);
      break;
    }
    case 'greek-spartan': {
      // Iconic crimson Spartan horsehair plume & flowing crimson cape
      const plume = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.24, 0.34), crimsonMat);
      plume.position.set(0, h + 0.06, -0.03);
      const cape = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.82, 0.05), crimsonMat);
      cape.position.set(0, h * 0.45, -0.22);
      cape.rotation.x = 0.16;
      adornments.add(plume, cape);
      break;
    }
    case 'greek-minotaur': {
      // Curved ivory Minotaur bull horns, snout, bronze nose-ring & double-headed Labrys axe
      const ivoryMat = new THREE.MeshStandardMaterial({ color: 0xe6d9b8, roughness: 0.55 });
      const furMat = new THREE.MeshStandardMaterial({ color: 0x472816, roughness: 0.92 });

      const bullHead = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.24, 0.28), furMat);
      bullHead.position.set(0, h * 0.9, 0.06);
      const noseRing = new THREE.Mesh(new THREE.TorusGeometry(0.042, 0.012, 6, 14), goldMat);
      noseRing.position.set(0, h * 0.84, 0.21);

      for (const sx of [-1, 1]) {
        const hornBase = new THREE.Mesh(
          new THREE.CylinderGeometry(0.032, 0.052, 0.24, 8),
          ivoryMat,
        );
        hornBase.position.set(sx * 0.22, h * 0.99, 0.04);
        hornBase.rotation.z = -sx * 1.15;
        const hornTip = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.22, 8), ivoryMat);
        hornTip.position.set(sx * 0.32, h + 0.11, 0.09);
        hornTip.rotation.z = -sx * 0.35;
        hornTip.rotation.x = 0.25;
        adornments.add(hornBase, hornTip);
      }

      // Double-headed Minoan Labrys battle axe
      const steelMat = new THREE.MeshStandardMaterial({
        color: 0xaab0b6,
        roughness: 0.3,
        metalness: 0.88,
      });
      const axeHandle = new THREE.Mesh(
        new THREE.CylinderGeometry(0.025, 0.025, 1.38, 8),
        darkBronzeMat,
      );
      axeHandle.position.set(0.42, 0.72, 0.22);
      axeHandle.rotation.x = 0.25;
      for (const sx of [-1, 1]) {
        const blade = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.24, 0.025), steelMat);
        blade.position.set(0.42 + sx * 0.12, 1.24, 0.36);
        blade.rotation.x = 0.25;
        adornments.add(blade);
      }
      adornments.add(bullHead, noseRing, axeHandle);
      break;
    }
    case 'greek-archer': {
      // Aegean-blue tattered Greek cloak, back quiver & curved bow
      const cloakMat = new THREE.MeshStandardMaterial({ color: 0x2c5c8a, roughness: 0.85 });
      const bowWood = new THREE.MeshStandardMaterial({ color: 0x5c381a, roughness: 0.82 });
      const cloak = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.72, 0.045), cloakMat);
      cloak.position.set(0, h * 0.48, -0.19);
      cloak.rotation.x = 0.12;
      const quiver = new THREE.Mesh(
        new THREE.CylinderGeometry(0.055, 0.045, 0.42, 8),
        darkBronzeMat,
      );
      quiver.position.set(0.12, h * 0.68, -0.22);
      quiver.rotation.z = -0.35;
      const bow = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.022, 6, 18, Math.PI), bowWood);
      bow.position.set(-0.34, h * 0.56, 0.24);
      bow.rotation.y = Math.PI / 2;
      bow.rotation.z = -Math.PI / 2;
      adornments.add(cloak, quiver, bow);
      break;
    }
    default:
      break;
  }

  markOwned(adornments);
  actorGroup.add(adornments);
}

/**
 * Builds an articulated 3D WWI trench soldier actor with authentic era gear:
 * - wwi-infantry: Field-grey greatcoat, Stahlhelm steel helmet, leather Y-straps, Mauser rifle + bayonet
 * - wwi-raider: Muddy olive tunic, spiked camo helmet, gas-scarf, spiked trench mace & knife
 * - wwi-patrol: Khaki uniform, Brodie dish helmet, rolled canvas bedroll pack & dispatch satchel
 */
export function buildWwiSoldierVisual(style: 'wwi-infantry' | 'wwi-raider' | 'wwi-patrol'): {
  root: THREE.Group;
  rig: ProceduralBipedRig;
} {
  const root = new THREE.Group();

  const coatColor =
    style === 'wwi-infantry' ? 0x4d564e : style === 'wwi-raider' ? 0x5c533c : 0x766644;
  const pantsColor = style === 'wwi-infantry' ? 0x3b423c : 0x4b412e;
  const helmetColor =
    style === 'wwi-infantry' ? 0x484e4a : style === 'wwi-raider' ? 0x6b5d3f : 0x5d5a48;

  const coatMat = new THREE.MeshStandardMaterial({ color: coatColor, roughness: 0.88 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: pantsColor, roughness: 0.9 });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xc99c7c, roughness: 0.78 });
  const leatherMat = new THREE.MeshStandardMaterial({ color: 0x3b2615, roughness: 0.72 });
  const steelMat = new THREE.MeshStandardMaterial({
    color: helmetColor,
    roughness: 0.36,
    metalness: 0.74,
  });
  const gunmetalMat = new THREE.MeshStandardMaterial({
    color: 0x383a3c,
    roughness: 0.32,
    metalness: 0.86,
  });
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x5e381c, roughness: 0.76 });

  const makeLeg = (sx: number): THREE.Group => {
    const leg = new THREE.Group();
    leg.position.set(sx * 0.12, 0.56, 0);
    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.068, 0.42, 8), pantsMat);
    thigh.position.y = -0.21;
    thigh.castShadow = true;
    const boot = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.16, 0.19), leatherMat);
    boot.position.set(0, -0.48, 0.03);
    boot.castShadow = true;
    leg.add(thigh, boot);
    return leg;
  };

  const leftLeg = makeLeg(-1);
  const rightLeg = makeLeg(1);
  root.add(leftLeg, rightLeg);

  const torso = new THREE.Group();
  torso.position.y = 0.56;
  root.add(torso);

  // Greatcoat skirt + chest + leather belt & ammo pouches
  const coatSkirt = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.24, 0.3, 10), coatMat);
  coatSkirt.position.y = 0.02;
  coatSkirt.castShadow = true;
  const chest = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.44, 0.22), coatMat);
  chest.position.y = 0.34;
  chest.castShadow = true;
  const belt = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.065, 0.24), leatherMat);
  belt.position.y = 0.17;
  torso.add(coatSkirt, chest, belt);

  // Front ammo pouches & leather Y-straps
  for (const sx of [-0.11, 0.11]) {
    const pouch = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.09, 0.06), leatherMat);
    pouch.position.set(sx, 0.19, 0.13);
    const strap = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.4, 0.24), leatherMat);
    strap.position.set(sx * 0.9, 0.36, 0);
    torso.add(pouch, strap);
  }

  // Backpack / bedroll pack
  const packMat = new THREE.MeshStandardMaterial({ color: 0x7c6f52, roughness: 0.92 });
  const pack = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.32, 0.13), packMat);
  pack.position.set(0, 0.36, -0.17);
  pack.castShadow = true;
  torso.add(pack);
  if (style === 'wwi-patrol') {
    const bedroll = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.34, 10), packMat);
    bedroll.rotation.z = Math.PI / 2;
    bedroll.position.set(0, 0.55, -0.16);
    torso.add(bedroll);
  }

  // Head + theme-authentic WWI helmet
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 10), skinMat);
  head.position.set(0, 0.69, 0);
  head.castShadow = true;
  torso.add(head);

  if (style === 'wwi-infantry') {
    // Classic German Stahlhelm (deep domed crown + flared neck guard brim)
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(0.155, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.58),
      steelMat,
    );
    dome.position.set(0, 0.72, -0.005);
    dome.castShadow = true;
    const brim = new THREE.Mesh(
      new THREE.CylinderGeometry(0.155, 0.185, 0.065, 14, 1, true),
      steelMat,
    );
    brim.position.set(0, 0.69, -0.015);
    torso.add(dome, brim);
  } else if (style === 'wwi-patrol') {
    // Classic British Brodie wide dish helmet
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(0.145, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.45),
      steelMat,
    );
    dome.position.set(0, 0.73, 0);
    dome.castShadow = true;
    const wideBrim = new THREE.Mesh(new THREE.CylinderGeometry(0.23, 0.24, 0.022, 18), steelMat);
    wideBrim.position.set(0, 0.74, 0);
    wideBrim.castShadow = true;
    torso.add(dome, wideBrim);
  } else {
    // Trench Raider: dark gas-mask scarf + camouflaged spiked trench helmet
    const mask = new THREE.Mesh(
      new THREE.CylinderGeometry(0.125, 0.13, 0.11, 10),
      new THREE.MeshStandardMaterial({ color: 0x26282b, roughness: 0.86 }),
    );
    mask.position.set(0, 0.65, 0.02);
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(0.15, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.55),
      steelMat,
    );
    dome.position.set(0, 0.72, 0);
    const spike = new THREE.Mesh(new THREE.ConeGeometry(0.025, 0.09, 6), gunmetalMat);
    spike.position.set(0, 0.89, 0);
    torso.add(mask, dome, spike);
  }

  // Articulated arms + authentic era weapons
  const leftArm = new THREE.Group();
  leftArm.position.set(-0.23, 0.5, 0);
  const lSleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.055, 0.42, 8), coatMat);
  lSleeve.position.y = -0.19;
  lSleeve.castShadow = true;
  const lGlove = new THREE.Mesh(new THREE.SphereGeometry(0.052, 8, 8), leatherMat);
  lGlove.position.y = -0.4;
  leftArm.add(lSleeve, lGlove);

  const rightArm = new THREE.Group();
  rightArm.position.set(0.23, 0.5, 0);
  const rSleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.055, 0.42, 8), coatMat);
  rSleeve.position.y = -0.19;
  rSleeve.castShadow = true;
  const rGlove = new THREE.Mesh(new THREE.SphereGeometry(0.052, 8, 8), leatherMat);
  rGlove.position.y = -0.4;
  rightArm.add(rSleeve, rGlove);

  if (style === 'wwi-infantry') {
    // Bolt-action Mauser rifle with steel bayonet held across the ready stance
    rightArm.rotation.x = -0.75;
    leftArm.rotation.x = -0.6;
    const stock = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.065, 0.72), woodMat);
    stock.position.set(-0.04, -0.38, 0.28);
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.016, 0.48, 8), gunmetalMat);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(-0.04, -0.36, 0.76);
    const bayonet = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.025, 0.26), gunmetalMat);
    bayonet.position.set(-0.04, -0.38, 1.02);
    rightArm.add(stock, barrel, bayonet);
  } else if (style === 'wwi-raider') {
    // Spiked wooden trench club in right hand + trench knife in left hand
    rightArm.rotation.x = -0.55;
    leftArm.rotation.x = -0.45;
    const club = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.024, 0.48, 8), woodMat);
    club.rotation.x = Math.PI / 2;
    club.position.set(0, -0.39, 0.24);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const stud = new THREE.Mesh(new THREE.ConeGeometry(0.015, 0.055, 5), gunmetalMat);
      stud.position.set(Math.cos(a) * 0.055, -0.39 + Math.sin(a) * 0.055, 0.4);
      stud.rotation.z = a - Math.PI / 2;
      rightArm.add(stud);
    }
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.04, 0.28), gunmetalMat);
    blade.position.set(0, -0.39, 0.18);
    rightArm.add(club);
    leftArm.add(blade);
  } else {
    // Field Patrolman: satchel on hip + compact carbine / trench baton
    const satchel = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.2, 0.22), packMat);
    satchel.position.set(-0.22, 0.14, 0.04);
    const cross = new THREE.Mesh(
      new THREE.BoxGeometry(0.125, 0.04, 0.1),
      new THREE.MeshStandardMaterial({ color: 0xb82420, roughness: 0.7 }),
    );
    cross.position.set(-0.22, 0.14, 0.04);
    const crossV = new THREE.Mesh(
      new THREE.BoxGeometry(0.125, 0.1, 0.04),
      new THREE.MeshStandardMaterial({ color: 0xb82420, roughness: 0.7 }),
    );
    crossV.position.set(-0.22, 0.14, 0.04);
    torso.add(satchel, cross, crossV);
  }

  torso.add(leftArm, rightArm);

  // Normalize exact height to ENEMY_HEIGHT (1.5m) with feet resting cleanly at y = 0.
  root.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(root);
  const currentH = box.max.y - box.min.y;
  const scale = currentH > 1e-4 ? ENEMY_HEIGHT / currentH : 1;
  root.scale.setScalar(scale);
  root.position.y = -box.min.y * scale;

  markOwned(root);
  return {
    root,
    rig: { torso, leftLeg, rightLeg, leftArm, rightArm, phase: Math.random() * Math.PI * 2 },
  };
}
