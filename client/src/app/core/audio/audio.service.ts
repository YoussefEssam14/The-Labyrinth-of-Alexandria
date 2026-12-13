import { computed, Injectable, signal } from '@angular/core';
import { MazeTheme } from '../assets/sprite.types';
import { AudioPreferences, SoundEffectId } from './audio.types';

const STORAGE_KEY = 'labyrinth_audio_prefs';

const GLOBAL_SFX_URLS: Partial<Record<SoundEffectId, string>> = {
  'ui-blip': 'assets/audio/ui-click.wav',
  'low-health': 'assets/audio/low-health.wav',
};

const ALIAS_TO_FILE: Partial<Record<SoundEffectId, string>> = {
  'life-loss': 'caught',
  teleport: 'portal',
  victory: 'win',
  defeat: 'lose',
};

const SFX_VOLUME: Record<SoundEffectId, number> = {
  'ui-blip': 0.5,
  step: 0.36,
  'wall-bump': 0.45,
  'gem-collect': 0.62,
  portal: 0.65,
  teleport: 0.65,
  caught: 0.72,
  'well-fall': 0.72,
  'life-loss': 0.72,
  'low-health': 0.52,
  win: 0.75,
  victory: 0.75,
  lose: 0.75,
  defeat: 0.75,
};

const BG_MUSIC_URL = 'assets/audio/bg-music.mp3';
const BG_MUSIC_VOLUME = 0.42;

/**
 * @brief Theme-aware audio manager for gameplay SFX and looping ambience.
 *
 * Each maze theme (`pharaonic`, `alexandria`, `greek`, `wwi`) provides its own
 * footsteps, wall bump, enemy-caught, well-fall, gem-collect, portal, victory,
 * defeat, and looping ambience tracks under `assets/audio/themes/<theme>/`.
 */
@Injectable({
  providedIn: 'root',
})
export class AudioService {
  readonly activeTheme = signal<MazeTheme>('pharaonic');
  readonly musicEnabled = signal<boolean>(true);
  readonly sfxEnabled = signal<boolean>(true);
  readonly muted = computed(() => !this.musicEnabled() && !this.sfxEnabled());

  private ambiencePlayer: HTMLAudioElement | null = null;
  private ambienceTheme: MazeTheme | null = null;
  private ambienceRequested = false;

  constructor() {
    this.loadPreferences();
  }

  /** Sets the active maze theme used when resolving themed gameplay SFX. */
  setTheme(theme: MazeTheme): void {
    this.activeTheme.set(theme);
  }

  /** Resolves the asset URL for a sound effect under the active or given theme. */
  resolveSfxUrl(effect: SoundEffectId, theme: MazeTheme = this.activeTheme()): string {
    const globalUrl = GLOBAL_SFX_URLS[effect];
    if (globalUrl) {
      return globalUrl;
    }
    const fileKey = ALIAS_TO_FILE[effect] ?? effect;
    return `assets/audio/themes/${theme}/${fileKey}.wav`;
  }

  /** Resolves the looping background music asset URL. */
  ambienceUrl(): string {
    return BG_MUSIC_URL;
  }

  toggleMusic(): void {
    this.musicEnabled.update((enabled) => !enabled);
    this.savePreferences();
    this.playSfx('ui-blip');
    this.syncAmbiencePlayback();
  }

  toggleSfx(): void {
    this.sfxEnabled.update((enabled) => !enabled);
    this.savePreferences();
    if (this.sfxEnabled()) {
      this.playSfx('ui-blip');
    }
  }

  toggleMute(): void {
    const nextEnabled = this.muted();
    this.musicEnabled.set(nextEnabled);
    this.sfxEnabled.set(nextEnabled);
    this.savePreferences();
    this.syncAmbiencePlayback();
    if (nextEnabled) {
      this.playSfx('ui-blip');
    }
  }

  startMusic(): void {
    this.startAmbience();
  }

  stopMusic(): void {
    this.stopAmbience();
  }

  /** Plays a one-shot sound effect for the active or specified maze theme. */
  playSfx(effect: SoundEffectId, theme: MazeTheme = this.activeTheme()): void {
    if (!this.sfxEnabled() || typeof Audio === 'undefined') {
      return;
    }
    try {
      const audio = new Audio(this.resolveSfxUrl(effect, theme));
      audio.volume = SFX_VOLUME[effect] ?? 0.6;
      const playResult = audio.play();
      if (playResult && typeof playResult.catch === 'function') {
        playResult.catch(() => undefined);
      }
    } catch {
      // Ignore audio playback failures in restricted or headless environments.
    }
  }

  /** Starts the looping background music track (respecting the music toggle). */
  startAmbience(theme: MazeTheme = this.activeTheme()): void {
    this.ambienceRequested = true;
    this.activeTheme.set(theme);

    if (!this.musicEnabled() || typeof Audio === 'undefined') {
      this.pauseAmbiencePlayer();
      return;
    }

    if (this.ambiencePlayer) {
      this.resumeAmbiencePlayer();
      return;
    }

    this.disposeAmbiencePlayer();
    try {
      const audio = new Audio(BG_MUSIC_URL);
      audio.loop = true;
      audio.volume = BG_MUSIC_VOLUME;
      this.ambiencePlayer = audio;
      this.ambienceTheme = theme;
      this.resumeAmbiencePlayer();
    } catch {
      // Ignore audio playback failures in restricted or headless environments.
    }
  }

  /** Stops and releases the looping background ambience track. */
  stopAmbience(): void {
    this.ambienceRequested = false;
    this.disposeAmbiencePlayer();
  }

  private syncAmbiencePlayback(): void {
    if (!this.ambienceRequested) {
      return;
    }
    if (this.musicEnabled()) {
      this.startAmbience(this.activeTheme());
    } else {
      this.pauseAmbiencePlayer();
    }
  }

  private resumeAmbiencePlayer(): void {
    if (!this.ambiencePlayer) {
      return;
    }
    try {
      const playResult = this.ambiencePlayer.play();
      if (playResult && typeof playResult.catch === 'function') {
        playResult.catch(() => undefined);
      }
    } catch {
      // Ignore autoplay blocks until user interaction.
    }
  }

  private pauseAmbiencePlayer(): void {
    try {
      this.ambiencePlayer?.pause();
    } catch {
      // Ignore pause errors in headless environments.
    }
  }

  private disposeAmbiencePlayer(): void {
    if (!this.ambiencePlayer) {
      return;
    }
    try {
      this.ambiencePlayer.pause();
      this.ambiencePlayer.currentTime = 0;
    } catch {
      // Ignore cleanup errors in headless environments.
    }
    this.ambiencePlayer = null;
    this.ambienceTheme = null;
  }

  private loadPreferences(): void {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        return;
      }
      const parsed = JSON.parse(raw) as Partial<AudioPreferences>;
      if (typeof parsed.musicEnabled === 'boolean') {
        this.musicEnabled.set(parsed.musicEnabled);
      }
      if (typeof parsed.sfxEnabled === 'boolean') {
        this.sfxEnabled.set(parsed.sfxEnabled);
      }
    } catch {
      // Ignore malformed storage values.
    }
  }

  private savePreferences(): void {
    try {
      const prefs: AudioPreferences = {
        musicEnabled: this.musicEnabled(),
        sfxEnabled: this.sfxEnabled(),
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
    } catch {
      // Ignore storage write errors.
    }
  }
}
