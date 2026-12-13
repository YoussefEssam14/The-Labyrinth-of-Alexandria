import { AudioPreferences } from './audio.types';
import { AudioService } from './audio.service';

const STORAGE_KEY = 'labyrinth_audio_prefs';

class FakeAudio {
  static instances: FakeAudio[] = [];

  loop = false;
  volume = 1;
  currentTime = 0;
  src: string;
  paused = true;

  private readonly listeners = new Map<string, Set<() => void>>();

  constructor(src = '') {
    this.src = src;
    FakeAudio.instances.push(this);
  }

  play(): Promise<void> {
    this.paused = false;
    return Promise.resolve();
  }

  pause(): void {
    this.paused = true;
  }

  addEventListener(type: string, listener: () => void): void {
    const bucket = this.listeners.get(type) ?? new Set<() => void>();
    bucket.add(listener);
    this.listeners.set(type, bucket);
  }

  removeEventListener(type: string, listener: () => void): void {
    this.listeners.get(type)?.delete(listener);
  }
}

describe('AudioService', () => {
  const originalAudio = globalThis.Audio;

  beforeEach(() => {
    localStorage.clear();
    FakeAudio.instances = [];
    globalThis.Audio = FakeAudio as unknown as typeof Audio;
  });

  afterEach(() => {
    globalThis.Audio = originalAudio;
  });

  function musicInstance(): FakeAudio {
    const music = FakeAudio.instances.find((a) => a.src.includes('bg-music'));
    if (!music) throw new Error('background music was not created');
    return music;
  }

  it('starts looping background music and pauses it while muted', () => {
    const service = new AudioService();

    service.startMusic();
    const music = musicInstance();
    expect(music.loop).toBe(true);
    expect(music.paused).toBe(false);

    service.toggleMute();
    expect(service.muted()).toBe(true);
    expect(music.paused).toBe(true);

    service.toggleMute();
    expect(service.muted()).toBe(false);
    expect(music.paused).toBe(false);
  });

  it('suppresses sound effects while the gameplay mute is on', () => {
    const service = new AudioService();
    service.toggleMute();

    const before = FakeAudio.instances.length;
    service.playSfx('gem-collect');
    expect(FakeAudio.instances.length).toBe(before);

    service.toggleMute();
    service.playSfx('gem-collect');
    expect(FakeAudio.instances.length).toBeGreaterThan(before);
  });

  it('keeps the music preference independent from the master mute', () => {
    const service = new AudioService();
    service.startMusic();

    service.toggleMusic();
    expect(service.musicEnabled()).toBe(false);
    expect(musicInstance().paused).toBe(true);

    service.toggleMusic();
    expect(service.musicEnabled()).toBe(true);
    expect(musicInstance().paused).toBe(false);
  });

  it('does not play music when the saved preference disabled it', () => {
    const prefs: AudioPreferences = { musicEnabled: false, sfxEnabled: true, muted: false };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));

    const service = new AudioService();
    service.startMusic();

    expect(musicInstance().paused).toBe(true);
  });

  it('persists the master mute across service instances', () => {
    const service = new AudioService();
    service.toggleMute();

    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}') as AudioPreferences;
    expect(saved.muted).toBe(true);

    const restored = new AudioService();
    expect(restored.muted()).toBe(true);
  });

  it('stops and releases the soundtrack when leaving the game', () => {
    const service = new AudioService();
    service.startMusic();
    const music = musicInstance();

    service.stopMusic();
    expect(music.paused).toBe(true);
    expect(music.src).toBe('');
  });
});
