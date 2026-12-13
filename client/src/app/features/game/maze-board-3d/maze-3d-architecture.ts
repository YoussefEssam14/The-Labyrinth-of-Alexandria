import * as THREE from 'three';
import { MazeDto } from '../../../core/api/dtos';
import { MazeTheme } from '../../../core/assets/sprite.types';
import { Position } from '../../../shared/models';
import { TILE_SIZE, ThemePalette3D, WALL_HEIGHT, gridToWorld } from './maze-3d.utils';

function markOwned(root: THREE.Object3D): void {
  root.userData['owned'] = true;
  root.traverse((obj) => {
    obj.userData['owned'] = true;
  });
}

function createEntranceSealTexture(theme: MazeTheme, palette: ThemePalette3D): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const cx = size / 2;
    const gold = `#${palette.accentGold.toString(16).padStart(6, '0')}`;

    if (theme === 'wwi') {
      // Heavy muddy timber duckboard landing mat with stenciled yellow-ochre extraction cross
      ctx.fillStyle = '#2d2217';
      ctx.fillRect(0, 0, size, size);
      for (let y = 10; y < size; y += 26) {
        ctx.fillStyle = (y / 26) % 2 === 0 ? '#4d3a27' : '#403020';
        ctx.fillRect(14, y, size - 28, 20);
        ctx.fillStyle = '#261c12';
        ctx.fillRect(28, y + 8, 6, 4);
        ctx.fillRect(size - 34, y + 8, 6, 4);
      }
      ctx.strokeStyle = 'rgba(218, 178, 84, 0.7)';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(cx, cx, 94, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(cx - 56, cx);
      ctx.lineTo(cx + 56, cx);
      ctx.moveTo(cx, cx - 56);
      ctx.lineTo(cx, cx + 56);
      ctx.stroke();
    } else if (theme === 'greek') {
      // White Pentelic marble mosaic with bronze Greek meander border & sunburst
      const bg = ctx.createRadialGradient(cx, cx, 10, cx, cx, cx);
      bg.addColorStop(0, '#dad3c2');
      bg.addColorStop(0.7, '#bdb5a2');
      bg.addColorStop(1, '#756f62');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, size, size);

      ctx.strokeStyle = '#6f5932';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(cx, cx, 112, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = gold;
      ctx.setLineDash([12, 8]);
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(cx, cx, 96, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = '#386088';
      ctx.beginPath();
      ctx.arc(cx, cx, 66, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = gold;
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(cx, cx);
        ctx.lineTo(cx + Math.cos(a - 0.1) * 18, cx + Math.sin(a - 0.1) * 18);
        ctx.lineTo(cx + Math.cos(a) * 58, cx + Math.sin(a) * 58);
        ctx.lineTo(cx + Math.cos(a + 0.1) * 18, cx + Math.sin(a + 0.1) * 18);
        ctx.closePath();
        ctx.fill();
      }
    } else if (theme === 'alexandria') {
      // Midnight lapis & inlaid Ptolemaic brass star-compass dial
      const bg = ctx.createRadialGradient(cx, cx, 12, cx, cx, cx);
      bg.addColorStop(0, '#122645');
      bg.addColorStop(0.7, '#151c28');
      bg.addColorStop(1, '#0b0e14');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, size, size);

      ctx.strokeStyle = gold;
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(cx, cx, 114, 0, Math.PI * 2);
      ctx.stroke();
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(cx, cx, 88, 0, Math.PI * 2);
      ctx.stroke();

      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a) * 44, cx + Math.sin(a) * 44);
        ctx.lineTo(cx + Math.cos(a) * 110, cx + Math.sin(a) * 110);
        ctx.stroke();
      }
      ctx.fillStyle = gold;
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(cx, cx);
        ctx.lineTo(cx + Math.cos(a - 0.14) * 20, cx + Math.sin(a - 0.14) * 20);
        ctx.lineTo(cx + Math.cos(a) * 82, cx + Math.sin(a) * 82);
        ctx.lineTo(cx + Math.cos(a + 0.14) * 20, cx + Math.sin(a + 0.14) * 20);
        ctx.closePath();
        ctx.fill();
      }
    } else {
      // Pharaonic carved bronze-and-sandstone 8-point sun-compass seal
      const bg = ctx.createRadialGradient(cx, cx, 10, cx, cx, cx);
      bg.addColorStop(0, '#2a2015');
      bg.addColorStop(0.7, '#1d160e');
      bg.addColorStop(1, '#100c08');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, size, size);

      ctx.strokeStyle = gold;
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(cx, cx, 114, 0, Math.PI * 2);
      ctx.stroke();
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(cx, cx, 94, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx, cx, 42, 0, Math.PI * 2);
      ctx.stroke();

      ctx.lineWidth = 2;
      for (let i = 0; i < 24; i++) {
        const a = (i / 24) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a) * 98, cx + Math.sin(a) * 98);
        ctx.lineTo(cx + Math.cos(a) * 110, cx + Math.sin(a) * 110);
        ctx.stroke();
      }

      ctx.fillStyle = gold;
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        const len = i % 2 === 0 ? 86 : 62;
        const spread = i % 2 === 0 ? 0.14 : 0.1;
        ctx.beginPath();
        ctx.moveTo(cx, cx);
        ctx.lineTo(cx + Math.cos(a - spread) * 24, cx + Math.sin(a - spread) * 24);
        ctx.lineTo(cx + Math.cos(a) * len, cx + Math.sin(a) * len);
        ctx.lineTo(cx + Math.cos(a + spread) * 24, cx + Math.sin(a + spread) * 24);
        ctx.closePath();
        ctx.fill();
      }
      ctx.fillStyle = '#3a2a14';
      ctx.beginPath();
      ctx.arc(cx, cx, 18, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = gold;
      ctx.lineWidth = 3;
      ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createShaftBeamTexture(isWwi: boolean): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createLinearGradient(0, 0, 0, 128);
    if (isWwi) {
      grad.addColorStop(0, 'rgba(185, 205, 215, 0.22)');
      grad.addColorStop(0.55, 'rgba(160, 182, 195, 0.08)');
      grad.addColorStop(1, 'rgba(140, 165, 180, 0)');
    } else {
      grad.addColorStop(0, 'rgba(255, 224, 165, 0.24)');
      grad.addColorStop(0.55, 'rgba(255, 210, 140, 0.08)');
      grad.addColorStop(1, 'rgba(255, 198, 120, 0)');
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 64, 128);
  }
  return new THREE.CanvasTexture(canvas);
}

/**
 * Builds a theme-matched Start / Entrance landmark:
 * - pharaonic: Octagonal carved sandstone sun-compass dais + 4 corner braziers + descent rope
 * - alexandria: Inlaid lapis-and-brass zodiac dais + 4 bronze tripod lamps + astrolabe plinth
 * - greek: White Pentelic marble stylobate mosaic + 4 fluted bronze tripod braziers
 * - wwi: Timber trench entry parapet with stacked sandbags, angled wooden trench ladder & field radio crate
 */
export function buildThemeEntrance(
  theme: MazeTheme,
  pos: Position,
  palette: ThemePalette3D,
  stoneTex: THREE.Texture | null,
  stoneBump: THREE.CanvasTexture | null,
  glowTex: THREE.CanvasTexture,
): THREE.Group {
  const w = gridToWorld(pos);
  const group = new THREE.Group();
  group.position.set(w.x, 0, w.z);

  const corners: [number, number][] = [
    [-0.68, -0.68],
    [0.68, -0.68],
    [-0.68, 0.68],
    [0.68, 0.68],
  ];

  const sealTex = createEntranceSealTexture(theme, palette);

  if (theme === 'wwi') {
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x4b3826, roughness: 0.88 });
    const bagMat = new THREE.MeshStandardMaterial({ color: 0x857557, roughness: 0.96 });
    const crateMat = new THREE.MeshStandardMaterial({ color: 0x434d36, roughness: 0.82 });
    const ironMat = new THREE.MeshStandardMaterial({
      color: 0x464a47,
      roughness: 0.44,
      metalness: 0.78,
    });

    // Timber duckboard landing mat
    const landing = new THREE.Mesh(
      new THREE.BoxGeometry(1.52, 0.05, 1.52),
      new THREE.MeshStandardMaterial({ map: sealTex, roughness: 0.84 }),
    );
    landing.position.y = 0.025;
    landing.receiveShadow = true;
    group.add(landing);

    // Stacked burlap sandbag clusters at diagonal corners
    const bagGeo = new THREE.BoxGeometry(0.32, 0.13, 0.18);
    for (const [cx, cz] of corners) {
      const a = Math.atan2(cz, cx);
      for (let stack = 0; stack < 2; stack++) {
        const bag = new THREE.Mesh(bagGeo, bagMat);
        bag.position.set(cx, 0.07 + stack * 0.11, cz);
        bag.rotation.y = -a + Math.PI / 4 + stack * 0.12;
        bag.castShadow = true;
        bag.receiveShadow = true;
        group.add(bag);
      }
    }

    // Angled wooden trench entry ladder climbing up out of the dugout
    const ladder = new THREE.Group();
    ladder.position.set(-0.48, 0.05, -0.45);
    ladder.rotation.x = -0.18;
    for (const sx of [-0.15, 0.15]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.05, WALL_HEIGHT + 0.55, 0.05), woodMat);
      rail.position.set(sx, (WALL_HEIGHT + 0.55) / 2, 0);
      rail.castShadow = true;
      ladder.add(rail);
    }
    for (let y = 0.25; y <= WALL_HEIGHT + 0.35; y += 0.32) {
      const rung = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.3, 6), woodMat);
      rung.rotation.z = Math.PI / 2;
      rung.position.set(0, y, 0);
      ladder.add(rung);
    }
    group.add(ladder);

    // Olive military field radio / ammo crate + glowing amber beacon lamp
    const crate = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.24, 0.24), crateMat);
    crate.position.set(0.56, 0.14, -0.52);
    crate.rotation.y = -0.4;
    crate.castShadow = true;
    const lanternCap = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.04, 8), ironMat);
    lanternCap.position.set(0.56, 0.41, -0.52);
    const lanternBulb = new THREE.Mesh(
      new THREE.CylinderGeometry(0.048, 0.052, 0.12, 8),
      new THREE.MeshBasicMaterial({ color: 0xebb45c }),
    );
    lanternBulb.position.set(0.56, 0.33, -0.52);
    const halo = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: glowTex,
        color: 0xffa842,
        transparent: true,
        opacity: 0.42,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    halo.position.set(0.56, 0.34, -0.52);
    halo.scale.set(0.36, 0.36, 1);
    group.add(crate, lanternCap, lanternBulb, halo);

    const shaftBeam = new THREE.Mesh(
      new THREE.CylinderGeometry(0.56, 0.86, WALL_HEIGHT + 0.5, 20, 1, true),
      new THREE.MeshBasicMaterial({
        map: createShaftBeamTexture(true),
        color: 0xb8ccd8,
        transparent: true,
        opacity: 0.18,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    shaftBeam.position.y = (WALL_HEIGHT + 0.5) / 2;
    group.add(shaftBeam);

    markOwned(group);
    const startLight = new THREE.PointLight(0xffb454, 1.7, 5.5, 1.8);
    startLight.position.set(0, 1.35, 0);
    group.add(startLight);
    return group;
  }

  // Ancient themed carved stone / marble dais (Pharaonic, Alexandria, Greek)
  const stoneColor = theme === 'greek' ? 0xdcd6c8 : theme === 'alexandria' ? 0xc8bba2 : 0xcfc3ae;
  const stoneMat = new THREE.MeshStandardMaterial({
    ...(stoneTex && theme !== 'greek' ? { map: stoneTex } : {}),
    ...(stoneBump ? { bumpMap: stoneBump, bumpScale: 0.06 } : {}),
    color: stoneColor,
    roughness: theme === 'greek' ? 0.72 : 0.86,
    metalness: 0.06,
  });
  const bronzeMat = new THREE.MeshStandardMaterial({
    color: palette.accentGold,
    roughness: 0.28,
    metalness: 0.88,
    envMapIntensity: 1.8,
  });
  const bowlMat = new THREE.MeshStandardMaterial({
    color: 0x3b2f22,
    roughness: 0.42,
    metalness: 0.78,
  });

  const plinthSegs = theme === 'pharaonic' ? 8 : 24;
  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.84, 0.92, 0.06, plinthSegs), stoneMat);
  plinth.rotation.y = Math.PI / 8;
  plinth.position.y = 0.03;
  plinth.receiveShadow = true;
  group.add(plinth);

  const seal = new THREE.Mesh(
    new THREE.CircleGeometry(0.72, 28),
    new THREE.MeshStandardMaterial({
      map: sealTex,
      roughness: 0.4,
      metalness: theme === 'greek' ? 0.25 : 0.62,
    }),
  );
  seal.rotation.x = -Math.PI / 2;
  seal.position.y = 0.064;
  seal.receiveShadow = true;
  group.add(seal);

  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.73, 0.026, 8, 32), bronzeMat);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.068;
  group.add(rim);

  // Corner brazier pedestals (fluted Greek columns, brass Alexandria tripods, carved Pharaonic blocks)
  const pedSegs = theme === 'greek' ? 12 : theme === 'alexandria' ? 8 : 6;
  const pedGeo = new THREE.CylinderGeometry(0.1, 0.135, 0.36, pedSegs);
  const bowlGeo = new THREE.CylinderGeometry(0.14, 0.08, 0.09, 10);
  const emberMat = new THREE.MeshBasicMaterial({
    color: theme === 'alexandria' ? 0xebc26c : 0xe8a848,
  });
  const emberGeo = new THREE.SphereGeometry(0.052, 8, 8);
  const haloMat = new THREE.SpriteMaterial({
    map: glowTex,
    color: palette.torchLight,
    transparent: true,
    opacity: 0.44,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  for (const [cx, cz] of corners) {
    const ped = new THREE.Mesh(pedGeo, theme === 'alexandria' ? bronzeMat : stoneMat);
    ped.position.set(cx, 0.18, cz);
    ped.castShadow = true;
    ped.receiveShadow = true;
    const bowl = new THREE.Mesh(bowlGeo, bowlMat);
    bowl.position.set(cx, 0.39, cz);
    const ember = new THREE.Mesh(emberGeo, emberMat);
    ember.position.set(cx, 0.44, cz);
    const halo = new THREE.Sprite(haloMat);
    halo.position.set(cx, 0.49, cz);
    halo.scale.set(0.3, 0.34, 1);
    group.add(ped, bowl, ember, halo);
  }

  // Coiled explorer descent rope on the dais + vertical ascent rope into overhead entry shaft
  const ropeMat = new THREE.MeshStandardMaterial({ color: 0x9b7e52, roughness: 0.94 });
  for (let i = 0; i < 3; i++) {
    const coil = new THREE.Mesh(new THREE.TorusGeometry(0.14 - i * 0.032, 0.018, 6, 16), ropeMat);
    coil.rotation.x = Math.PI / 2;
    coil.position.set(-0.46, 0.082 + i * 0.018, -0.42);
    group.add(coil);
  }
  const ascentRope = new THREE.Mesh(
    new THREE.CylinderGeometry(0.016, 0.016, WALL_HEIGHT + 0.6, 6),
    ropeMat,
  );
  ascentRope.position.set(-0.46, (WALL_HEIGHT + 0.6) / 2 + 0.08, -0.42);
  group.add(ascentRope);

  const shaftBeam = new THREE.Mesh(
    new THREE.CylinderGeometry(0.54, 0.84, WALL_HEIGHT + 0.5, 20, 1, true),
    new THREE.MeshBasicMaterial({
      map: createShaftBeamTexture(false),
      color: theme === 'alexandria' ? 0x9cd0ff : palette.accentGold,
      transparent: true,
      opacity: 0.24,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  shaftBeam.position.y = (WALL_HEIGHT + 0.5) / 2;
  group.add(shaftBeam);

  markOwned(group);

  const startLight = new THREE.PointLight(palette.torchLight, 1.8, 5.5, 1.8);
  startLight.position.set(0, 1.35, 0);
  group.add(startLight);
  return group;
}

/**
 * Builds a theme-matched monumental Exit Portal oriented toward the adjacent walkable corridor:
 * - pharaonic: Golden Egyptian Pylon Gateway with winged-sun lintel & blazing sanctuary light
 * - alexandria: Ptolemaic Lighthouse Archway with twin columns & sapphire-gold harbor beacon
 * - greek: White Pentelic Marble Doric Temple Pediment Portal with golden sanctuary glow
 * - wwi: Fortified Steel Trench Bunker Blast Door with handwheel, timber frame & emerald extraction flare
 */
export function buildThemeExit(
  theme: MazeTheme,
  pos: Position,
  maze: MazeDto,
  palette: ThemePalette3D,
  glowTex: THREE.CanvasTexture,
): THREE.Group {
  const w = gridToWorld(pos);
  const group = new THREE.Group();
  group.position.set(w.x, 0, w.z);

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

  const goldMat = new THREE.MeshStandardMaterial({
    color: palette.accentGold,
    roughness: 0.25,
    metalness: 0.9,
    envMapIntensity: 1.9,
  });

  if (theme === 'wwi') {
    const steelMat = new THREE.MeshStandardMaterial({
      color: 0x454a47,
      roughness: 0.42,
      metalness: 0.84,
      envMapIntensity: 1.6,
    });
    const timberMat = new THREE.MeshStandardMaterial({ color: 0x3e2d1d, roughness: 0.9 });
    const bagMat = new THREE.MeshStandardMaterial({ color: 0x857557, roughness: 0.96 });

    // Reinforced bunker timber frame + riveted steel blast doorway
    for (const sx of [-0.74, 0.74]) {
      const beam = new THREE.Mesh(new THREE.BoxGeometry(0.24, WALL_HEIGHT * 0.98, 0.34), timberMat);
      beam.position.set(sx, (WALL_HEIGHT * 0.98) / 2, 0.05);
      beam.castShadow = true;
      beam.receiveShadow = true;
      group.add(beam);

      for (let stack = 0; stack < 3; stack++) {
        const bag = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.13, 0.2), bagMat);
        bag.position.set(sx * 1.04, 0.07 + stack * 0.12, 0.36);
        bag.castShadow = true;
        group.add(bag);
      }
    }
    const lintel = new THREE.Mesh(new THREE.BoxGeometry(1.86, 0.28, 0.4), timberMat);
    lintel.position.set(0, WALL_HEIGHT - 0.14, 0.08);
    lintel.castShadow = true;
    const blastDoor = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.72, 0.12), steelMat);
    blastDoor.position.set(0, 0.88, -0.02);
    const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.024, 8, 18), steelMat);
    wheel.position.set(0.22, 0.95, 0.06);

    // Emerald extraction flare glow spilling through the bunker frame
    const flareDoor = new THREE.Mesh(
      new THREE.PlaneGeometry(0.96, 1.56),
      new THREE.MeshBasicMaterial({
        color: 0x5effa0,
        transparent: true,
        opacity: 0.42,
        side: THREE.DoubleSide,
      }),
    );
    flareDoor.position.set(0, 0.86, 0.08);

    const flareLamp = new THREE.Mesh(
      new THREE.SphereGeometry(0.08, 10, 8),
      new THREE.MeshBasicMaterial({ color: 0x9cffbe }),
    );
    flareLamp.position.set(0, WALL_HEIGHT - 0.3, 0.26);
    const flareHalo = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: glowTex,
        color: 0x4ef596,
        transparent: true,
        opacity: 0.85,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    flareHalo.position.set(0, WALL_HEIGHT - 0.3, 0.28);
    flareHalo.scale.set(0.85, 0.85, 1);

    group.add(lintel, blastDoor, wheel, flareDoor, flareLamp, flareHalo);
    markOwned(group);

    const exitBeacon = new THREE.PointLight(0x52ff9b, 6.2, 10.5, 1.6);
    exitBeacon.position.set(0, 1.5, 0.65);
    group.add(exitBeacon);
    return group;
  }

  const stoneMat = new THREE.MeshStandardMaterial({
    color: theme === 'greek' ? 0xe0dad0 : theme === 'alexandria' ? 0xcabca0 : 0xc6a066,
    roughness: theme === 'greek' ? 0.68 : 0.86,
    metalness: 0.05,
  });

  if (theme === 'greek') {
    // White Pentelic marble Doric columns + triangular carved pediment
    for (const sx of [-0.74, -0.5, 0.5, 0.74]) {
      const col = new THREE.Mesh(
        new THREE.CylinderGeometry(0.095, 0.115, WALL_HEIGHT * 0.78, 12),
        stoneMat,
      );
      col.position.set(sx, (WALL_HEIGHT * 0.78) / 2, 0.14);
      col.castShadow = true;
      col.receiveShadow = true;
      const cap = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.08, 0.24), stoneMat);
      cap.position.set(sx, WALL_HEIGHT * 0.78 + 0.04, 0.14);
      group.add(col, cap);
    }
    const architrave = new THREE.Mesh(new THREE.BoxGeometry(1.86, 0.14, 0.38), stoneMat);
    architrave.position.set(0, WALL_HEIGHT * 0.84, 0.14);
    const pedShape = new THREE.Shape();
    pedShape.moveTo(-0.96, 0);
    pedShape.lineTo(0.96, 0);
    pedShape.lineTo(0, 0.44);
    pedShape.closePath();
    const pedGeo = new THREE.ExtrudeGeometry(pedShape, { depth: 0.32, bevelEnabled: false });
    pedGeo.center();
    const pediment = new THREE.Mesh(pedGeo, stoneMat);
    pediment.position.set(0, WALL_HEIGHT * 0.84 + 0.28, 0.14);
    pediment.castShadow = true;
    const emblem = new THREE.Mesh(new THREE.CircleGeometry(0.11, 16), goldMat);
    emblem.position.set(0, WALL_HEIGHT * 0.84 + 0.22, 0.31);
    group.add(architrave, pediment, emblem);
  } else if (theme === 'alexandria') {
    // Ptolemaic arched lighthouse portal + twin columns + astrolabe keystone
    for (const sx of [-0.72, 0.72]) {
      const col = new THREE.Mesh(
        new THREE.CylinderGeometry(0.12, 0.14, WALL_HEIGHT * 0.82, 14),
        stoneMat,
      );
      col.position.set(sx, (WALL_HEIGHT * 0.82) / 2, 0.12);
      col.castShadow = true;
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.13, 0.14, 12), goldMat);
      cap.position.set(sx, WALL_HEIGHT * 0.82 + 0.07, 0.12);
      group.add(col, cap);
    }
    const arch = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.13, 10, 24, Math.PI), stoneMat);
    arch.position.set(0, 1.4, 0.12);
    arch.castShadow = true;
    const keystone = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.025, 8, 20), goldMat);
    keystone.position.set(0, 2.08, 0.24);
    group.add(arch, keystone);
  } else {
    // Pharaonic monumental battered sandstone Pylon towers + gilded winged-sun lintel
    for (const sx of [-0.7, 0.7]) {
      const tower = new THREE.Mesh(
        new THREE.CylinderGeometry(0.24, 0.34, WALL_HEIGHT * 1.02, 4),
        stoneMat,
      );
      tower.rotation.y = Math.PI / 4;
      tower.position.set(sx, (WALL_HEIGHT * 1.02) / 2, 0.1);
      tower.castShadow = true;
      tower.receiveShadow = true;
      const cornice = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.12, 0.52), goldMat);
      cornice.position.set(sx, WALL_HEIGHT * 1.02, 0.1);
      group.add(tower, cornice);
    }
    const lintel = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.3, 0.38), stoneMat);
    lintel.position.set(0, WALL_HEIGHT * 0.86, 0.1);
    const sunDisc = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 10), goldMat);
    sunDisc.scale.set(1, 1, 0.45);
    sunDisc.position.set(0, WALL_HEIGHT * 0.86, 0.3);
    const wings = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.09, 0.04), goldMat);
    wings.position.set(0, WALL_HEIGHT * 0.86, 0.29);
    group.add(lintel, sunDisc, wings);
  }

  // Radiant golden sanctuary portal membrane + soft HDR bloom aura
  const portalColor = theme === 'alexandria' ? 0x62d0ff : palette.accentGold;
  const portalGlow = new THREE.Mesh(
    new THREE.PlaneGeometry(0.96, 1.56),
    new THREE.MeshBasicMaterial({
      color: portalColor,
      transparent: true,
      opacity: 0.78,
      side: THREE.DoubleSide,
    }),
  );
  portalGlow.position.set(0, 0.84, 0.08);
  group.add(portalGlow);

  markOwned(group);

  const exitBeacon = new THREE.PointLight(portalColor, 6.2, 10.5, 1.6);
  exitBeacon.position.set(0, 1.5, 0.65);
  group.add(exitBeacon);
  return group;
}

/**
 * Builds a caged WWI industrial hurricane trench lamp for corridor walls (replacing medieval torches in WWI).
 */
export function buildWwiWallLantern(
  glowTex: THREE.CanvasTexture,
  palette: ThemePalette3D,
): { group: THREE.Group; flame: THREE.Mesh; halo: THREE.Sprite } {
  const group = new THREE.Group();
  const ironMat = new THREE.MeshStandardMaterial({
    color: 0x383c39,
    roughness: 0.45,
    metalness: 0.84,
  });

  const bracket = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 0.28), ironMat);
  bracket.position.set(0, 0.28, 0.12);
  const topCap = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.09, 10), ironMat);
  topCap.position.set(0, 0.2, 0.22);
  const bottomCup = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.1, 0.08, 10), ironMat);
  bottomCup.position.set(0, -0.04, 0.22);

  // Protective steel wire cage ribs around the glass lamp
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    const rib = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.2, 4), ironMat);
    rib.position.set(Math.cos(a) * 0.085, 0.08, 0.22 + Math.sin(a) * 0.085);
    group.add(rib);
  }

  const flame = new THREE.Mesh(
    new THREE.CylinderGeometry(0.056, 0.056, 0.14, 10),
    new THREE.MeshBasicMaterial({ color: 0xe8b45a }),
  );
  flame.position.set(0, 0.08, 0.22);

  const halo = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: glowTex,
      color: palette.torchLight,
      transparent: true,
      opacity: 0.42,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  halo.position.set(0, 0.08, 0.22);
  halo.scale.set(0.36, 0.4, 1);

  group.add(bracket, topCap, bottomCup, flame, halo);
  markOwned(group);
  return { group, flame, halo };
}

/**
 * Builds a WWI wooden munition crate & sandbag cluster for trench corridors (replacing medieval candle shelves).
 */
export function buildWwiCorridorProp(): THREE.Group {
  const group = new THREE.Group();
  const crateMat = new THREE.MeshStandardMaterial({ color: 0x4d432e, roughness: 0.88 });
  const ironMat = new THREE.MeshStandardMaterial({
    color: 0x323432,
    roughness: 0.5,
    metalness: 0.8,
  });
  const bagMat = new THREE.MeshStandardMaterial({ color: 0x867658, roughness: 0.96 });

  const crate = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.34, 0.3), crateMat);
  crate.position.set(0, 0.17, 0.16);
  crate.castShadow = true;
  crate.receiveShadow = true;
  const strap = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.05, 0.32), ironMat);
  strap.position.set(0, 0.17, 0.16);
  const bag = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.13, 0.18), bagMat);
  bag.position.set(0.05, 0.4, 0.15);
  bag.rotation.y = 0.22;
  bag.castShadow = true;

  group.add(crate, strap, bag);
  markOwned(group);
  return group;
}
