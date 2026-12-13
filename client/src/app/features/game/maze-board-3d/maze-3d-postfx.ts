import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { MazeTheme } from '../../../core/assets/sprite.types';
import { GraphicsQuality } from './maze-3d.utils';

interface ThemeGradeConfig {
  tint: [number, number, number];
  saturation: number;
  contrast: number;
  vignetteStrength: number;
  grainAmount: number;
  bloomStrength: number;
  bloomThreshold: number;
}

const THEME_GRADES: Record<MazeTheme, ThemeGradeConfig> = {
  pharaonic: {
    tint: [1.03, 0.99, 0.93],
    saturation: 1.06,
    contrast: 1.05,
    vignetteStrength: 0.34,
    grainAmount: 0.015,
    bloomStrength: 0.18,
    bloomThreshold: 1.06,
  },
  alexandria: {
    tint: [1.0, 1.01, 1.04],
    saturation: 1.06,
    contrast: 1.05,
    vignetteStrength: 0.3,
    grainAmount: 0.014,
    bloomStrength: 0.2,
    bloomThreshold: 1.04,
  },
  greek: {
    tint: [1.01, 1.02, 1.04],
    saturation: 1.08,
    contrast: 1.05,
    vignetteStrength: 0.28,
    grainAmount: 0.014,
    bloomStrength: 0.18,
    bloomThreshold: 1.08,
  },
  wwi: {
    tint: [0.96, 0.98, 0.93],
    saturation: 0.82,
    contrast: 1.09,
    vignetteStrength: 0.4,
    grainAmount: 0.022,
    bloomStrength: 0.17,
    bloomThreshold: 1.05,
  },
};

const CINEMATIC_GRADE_SHADER = {
  uniforms: {
    tDiffuse: { value: null as THREE.Texture | null },
    uTint: { value: new THREE.Vector3(1.05, 0.99, 0.91) },
    uSaturation: { value: 1.08 },
    uContrast: { value: 1.07 },
    uVignette: { value: 0.34 },
    uGrain: { value: 0.018 },
    uTime: { value: 0 },
    uDanger: { value: 0 },
  },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform vec3 uTint;
    uniform float uSaturation;
    uniform float uContrast;
    uniform float uVignette;
    uniform float uGrain;
    uniform float uTime;
    uniform float uDanger;
    varying vec2 vUv;

    float rand(vec2 co) {
      return fract(sin(dot(co.xy, vec2(12.9898, 78.233))) * 43758.5453);
    }

    void main() {
      vec4 tex = texture2D(tDiffuse, vUv);
      vec3 col = tex.rgb;

      // Subtle S-curve cinematic contrast & theme tint
      col = ((col - 0.5) * uContrast + 0.5) * uTint;
      float luma = dot(col, vec3(0.299, 0.587, 0.114));
      col = mix(vec3(luma), col, uSaturation);

      // Subtle dark crypt edge vignette + pulsing crimson danger heartbeat vignette
      vec2 centered = vUv - 0.5;
      float dist = length(centered) * 1.4142;
      float vig = smoothstep(0.52, 1.18, dist);
      col *= 1.0 - vig * uVignette;

      if (uDanger > 0.005) {
        float pulse = 0.65 + 0.35 * sin(uTime * 6.5);
        float dangerEdge = smoothstep(0.42, 1.05, dist) * uDanger * pulse;
        col = mix(col, vec3(0.62, 0.04, 0.03), clamp(dangerEdge * 0.62, 0.0, 0.58));
      }

      // Fine subtle cinema film grain
      float grain = (rand(vUv * 400.0 + fract(uTime * 1.37)) - 0.5) * uGrain;
      col = clamp(col + grain, 0.0, 1.0);

      gl_FragColor = vec4(col, tex.a);
    }
  `,
};

/**
 * AAA Post-processing pipeline wrapping Three.js EffectComposer:
 * RenderPass -> selective HDR UnrealBloomPass -> Theme Cinematic Color Grade + Danger Pulse -> OutputPass.
 * Automatically falls back to direct rendering in Medium mode or unsupported contexts.
 */
export class Maze3dPostFx {
  private composer: EffectComposer | null = null;
  private bloomPass: UnrealBloomPass | null = null;
  private gradePass: ShaderPass | null = null;
  private quality: GraphicsQuality = 'ultra';
  private activeTheme: MazeTheme = 'pharaonic';

  constructor(
    private readonly renderer: THREE.WebGLRenderer,
    private readonly scene: THREE.Scene,
    private readonly camera: THREE.PerspectiveCamera,
    width: number,
    height: number,
  ) {
    try {
      const w = Math.max(1, Math.floor(width));
      const h = Math.max(1, Math.floor(height));
      const composer = new EffectComposer(renderer);
      composer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
      composer.setSize(w, h);

      const renderPass = new RenderPass(scene, camera);
      const bloomPass = new UnrealBloomPass(
        new THREE.Vector2(Math.max(1, Math.floor(w / 2)), Math.max(1, Math.floor(h / 2))),
        0.18,
        0.3,
        1.06,
      );
      const gradePass = new ShaderPass(CINEMATIC_GRADE_SHADER);
      const outputPass = new OutputPass();

      composer.addPass(renderPass);
      composer.addPass(bloomPass);
      composer.addPass(outputPass);
      composer.addPass(gradePass);

      this.composer = composer;
      this.bloomPass = bloomPass;
      this.gradePass = gradePass;
      this.applyThemeGrade(this.activeTheme);
    } catch {
      this.composer = null;
    }
  }

  setTheme(theme: MazeTheme): void {
    this.activeTheme = theme;
    this.applyThemeGrade(theme);
  }

  setQuality(quality: GraphicsQuality): void {
    this.quality = quality;
    if (this.bloomPass) {
      this.bloomPass.enabled = quality === 'ultra';
    }
  }

  setPixelRatio(ratio: number): void {
    this.composer?.setPixelRatio(ratio);
  }

  resize(width: number, height: number): void {
    const w = Math.max(1, Math.floor(width));
    const h = Math.max(1, Math.floor(height));
    this.composer?.setSize(w, h);
    this.bloomPass?.resolution.set(Math.max(1, Math.floor(w / 2)), Math.max(1, Math.floor(h / 2)));
  }

  render(clockSeconds: number, dangerLevel: number): void {
    if (this.composer && this.quality === 'ultra') {
      if (this.gradePass) {
        this.gradePass.uniforms['uTime'].value = clockSeconds;
        this.gradePass.uniforms['uDanger'].value = Math.max(0, Math.min(1, dangerLevel));
      }
      this.composer.render();
    } else {
      this.renderer.render(this.scene, this.camera);
    }
  }

  dispose(): void {
    this.bloomPass?.dispose();
    this.composer?.dispose();
    this.composer = null;
    this.bloomPass = null;
    this.gradePass = null;
  }

  private applyThemeGrade(theme: MazeTheme): void {
    const cfg = THEME_GRADES[theme];
    if (this.bloomPass) {
      this.bloomPass.strength = cfg.bloomStrength;
      this.bloomPass.threshold = cfg.bloomThreshold;
    }
    if (this.gradePass) {
      const u = this.gradePass.uniforms;
      (u['uTint'].value as THREE.Vector3).set(cfg.tint[0], cfg.tint[1], cfg.tint[2]);
      u['uSaturation'].value = cfg.saturation;
      u['uContrast'].value = cfg.contrast;
      u['uVignette'].value = cfg.vignetteStrength;
      u['uGrain'].value = cfg.grainAmount;
    }
  }
}
