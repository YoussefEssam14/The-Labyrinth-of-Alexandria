import { Injectable, signal } from '@angular/core';
import { AudioPreferences, SoundEffectId } from './audio.types';

const STORAGE_KEY = 'labyrinth_audio_prefs';
const MUSIC_URL = 'assets/audio/bg-music.mp3';
const MUSIC_VOLUME = 0.45;
const SFX_VOLUME = 0.6;

const SFX_URLS: Record<SoundEffectId, string> = {
  'ui-blip': 'assets/audio/ui-click.wav',
  'gem-collect': 'assets/audio/02_gem_collect.wav',
  'life-loss': 'assets/audio/01_enemy_eats_player.wav',
  teleport: 'assets/audio/03_loophole_teleport.wav',
  'well-fall': 'assets/audio/04_fall_into_well.wav',
  victory: 'assets/audio/pharaonic_victory_theme.wav',
  defeat: 'assets/audio/pharaonic_defeat_theme.wav',
};

/**
 * Owns every sound the game can make. A single master `muted` flag sits on top
 * of the per-channel music/SFX preferences so one button can silence a whole
 * gameplay session without forgetting the user's individual choices.
 */
@Injectable({
  providedIn: 'root',
})
export class AudioService {
  readonly musicEnabled = signal<boolean>(true);
  readonly sfxEnabled = signal<boolean>(true);
  readonly muted = signal<boolean>(false);

  private music: HTMLAudioElement | null = null;
  private unlockBound = false;
  private readonly activeSfx = new Set<HTMLAudioElement>();

  constructor() {
    this.loadPreferences();
  }

  // ---- Background music ---------------------------------------------------

  /** Starts the looping soundtrack, honouring the music preference and mute flag. */
  startMusic(): void {
    if (typeof Audio === 'undefined') return;
    if (!this.music) {
      const music = new Audio(MUSIC_URL);
      music.loop = true;
      music.volume = MUSIC_VOLUME;
      this.music = music;
    }
    this.syncMusicPlayback();
  }

  /** Stops the soundtrack and clears any lingering effects when leaving a game. */
  stopMusic(): void {
    this.unbindAutoplayUnlock();
    this.pauseAllSfx();

    const music = this.music;
    this.music = null;
    if (music) {
      music.pause();
      music.currentTime = 0;
      music.src = '';
    }
  }

  // ---- Toggles ------------------------------------------------------------

  toggleMusic(): void {
    this.musicEnabled.update((enabled) => !enabled);
    this.savePreferences();
    this.playSfx('ui-blip');
    this.syncMusicPlayback();
  }

  toggleSfx(): void {
    this.sfxEnabled.update((enabled) => !enabled);
    this.savePreferences();
    if (this.sfxEnabled()) {
      this.playSfx('ui-blip');
    }
  }

  /** Master mute used by the in-game button: silences music and effects together. */
  toggleMute(): void {
    const next = !this.muted();
    this.muted.set(next);
    this.savePreferences();

    if (next) {
      this.pauseAllSfx();
      this.music?.pause();
      this.unbindAutoplayUnlock();
      return;
    }

    this.syncMusicPlayback();
    this.playSfx('ui-blip');
  }

  // ---- Sound effects ------------------------------------------------------

  playSfx(effect: SoundEffectId): void {
    if (this.muted() || !this.sfxEnabled() || typeof Audio === 'undefined') {
      return;
    }
    try {
      const audio = new Audio(SFX_URLS[effect]);
      audio.volume = SFX_VOLUME;
      this.trackSfx(audio);

      const playResult = audio.play();
      if (playResult && typeof playResult.catch === 'function') {
        playResult.catch(() => this.activeSfx.delete(audio));
      }
    } catch {
      // Ignore audio playback failures in restricted or headless environments.
    }
  }

  // ---- Internals ----------------------------------------------------------

  private syncMusicPlayback(): void {
    const music = this.music;
    if (!music) return;

    if (!this.musicEnabled() || this.muted()) {
      music.pause();
      this.unbindAutoplayUnlock();
      return;
    }

    try {
      const playResult = music.play();
      if (playResult && typeof playResult.catch === 'function') {
        // Browsers block autoplay until the first user gesture.
        playResult.catch(() => this.bindAutoplayUnlock());
      }
    } catch {
      this.bindAutoplayUnlock();
    }
  }

  private readonly unlockOnGesture = (): void => {
    this.unbindAutoplayUnlock();
    if (this.music && this.musicEnabled() && !this.muted()) {
      void this.music.play().catch(() => undefined);
    }
  };

  private bindAutoplayUnlock(): void {
    if (this.unlockBound || typeof window === 'undefined') return;
    this.unlockBound = true;
    window.addEventListener('pointerdown', this.unlockOnGesture);
    window.addEventListener('keydown', this.unlockOnGesture);
  }

  private unbindAutoplayUnlock(): void {
    if (!this.unlockBound || typeof window === 'undefined') return;
    this.unlockBound = false;
    window.removeEventListener('pointerdown', this.unlockOnGesture);
    window.removeEventListener('keydown', this.unlockOnGesture);
  }

  private trackSfx(audio: HTMLAudioElement): void {
    this.activeSfx.add(audio);
    const release = () => this.activeSfx.delete(audio);
    audio.addEventListener('ended', release, { once: true });
    audio.addEventListener('error', release, { once: true });
  }

  private pauseAllSfx(): void {
    for (const audio of this.activeSfx) {
      audio.pause();
    }
    this.activeSfx.clear();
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
      if (typeof parsed.muted === 'boolean') {
        this.muted.set(parsed.muted);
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
        muted: this.muted(),
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
    } catch {
      // Ignore storage write errors.
    }
  }
}
