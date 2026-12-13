import { Injectable, signal } from '@angular/core';
import { AudioPreferences, SoundEffectId } from './audio.types';

const STORAGE_KEY = 'labyrinth_audio_prefs';

const SFX_URLS: Record<SoundEffectId, string> = {
  'ui-blip': 'assets/audio/ui-click.wav',
  'gem-collect': 'assets/audio/02_gem_collect.wav',
  'life-loss': 'assets/audio/01_enemy_eats_player.wav',
  teleport: 'assets/audio/03_loophole_teleport.wav',
  'well-fall': 'assets/audio/04_fall_into_well.wav',
  victory: 'assets/audio/pharaonic_victory_theme.wav',
  defeat: 'assets/audio/pharaonic_defeat_theme.wav',
};

@Injectable({
  providedIn: 'root',
})
export class AudioService {
  readonly musicEnabled = signal<boolean>(true);
  readonly sfxEnabled = signal<boolean>(true);

  constructor() {
    this.loadPreferences();
  }

  toggleMusic(): void {
    this.musicEnabled.update((enabled) => !enabled);
    this.savePreferences();
    this.playSfx('ui-blip');
  }

  toggleSfx(): void {
    this.sfxEnabled.update((enabled) => !enabled);
    this.savePreferences();
    if (this.sfxEnabled()) {
      this.playSfx('ui-blip');
    }
  }

  playSfx(effect: SoundEffectId): void {
    if (!this.sfxEnabled() || typeof Audio === 'undefined') {
      return;
    }
    try {
      const audio = new Audio(SFX_URLS[effect]);
      audio.volume = 0.6;
      const playResult = audio.play();
      if (playResult && typeof playResult.catch === 'function') {
        playResult.catch(() => undefined);
      }
    } catch {
      // Ignore audio playback failures in restricted or headless environments.
    }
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
