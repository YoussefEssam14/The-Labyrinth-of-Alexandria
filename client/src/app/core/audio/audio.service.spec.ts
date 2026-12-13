import { TestBed } from '@angular/core/testing';
import { AudioService } from './audio.service';

describe('AudioService', () => {
  let service: AudioService;

  beforeEach(() => {
    localStorage.removeItem('labyrinth_audio_prefs');
    TestBed.configureTestingModule({});
    service = TestBed.inject(AudioService);
  });

  afterEach(() => {
    service.stopAmbience();
    localStorage.removeItem('labyrinth_audio_prefs');
  });

  it('resolves theme-specific SFX URLs and keeps the original bg-music background track', () => {
    for (const theme of ['pharaonic', 'alexandria', 'greek', 'wwi'] as const) {
      service.setTheme(theme);
      expect(service.resolveSfxUrl('step')).toBe(`assets/audio/themes/${theme}/step.wav`);
      expect(service.resolveSfxUrl('gem-collect')).toBe(
        `assets/audio/themes/${theme}/gem-collect.wav`,
      );
      expect(service.ambienceUrl()).toBe('assets/audio/bg-music.mp3');
    }
  });

  it('maps legacy SFX aliases to theme-matched sound files and keeps global clips shared', () => {
    service.setTheme('wwi');
    expect(service.resolveSfxUrl('life-loss')).toBe('assets/audio/themes/wwi/caught.wav');
    expect(service.resolveSfxUrl('teleport')).toBe('assets/audio/themes/wwi/portal.wav');
    expect(service.resolveSfxUrl('victory')).toBe('assets/audio/themes/wwi/win.wav');
    expect(service.resolveSfxUrl('defeat')).toBe('assets/audio/themes/wwi/lose.wav');
    expect(service.resolveSfxUrl('ui-blip')).toBe('assets/audio/ui-click.wav');
    expect(service.resolveSfxUrl('low-health')).toBe('assets/audio/low-health.wav');
  });

  it('persists music and sfx toggle preferences', () => {
    expect(service.sfxEnabled()).toBe(true);
    service.toggleSfx();
    expect(service.sfxEnabled()).toBe(false);
    service.toggleMusic();
    expect(service.musicEnabled()).toBe(false);

    const saved = JSON.parse(localStorage.getItem('labyrinth_audio_prefs') ?? '{}');
    expect(saved).toEqual({ musicEnabled: false, sfxEnabled: false });
  });
});
