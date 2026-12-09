import { TestBed } from '@angular/core/testing';
import { take } from 'rxjs';
import { SpriteAnimationService } from './sprite-animation.service';

describe('SpriteAnimationService', () => {
  let service: SpriteAnimationService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(SpriteAnimationService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('should throw when animation is unknown', () => {
    expect(() => service.play('unknown-anim')).toThrow('Animation not found: unknown-anim');
  });

  it('should emit looped animation frame keys', () => {
    vi.useFakeTimers();
    const emitted: string[] = [];

    service.play('hero-idle').pipe(take(5)).subscribe((frame) => emitted.push(frame));
    vi.advanceTimersByTime(800);

    expect(emitted).toEqual([
      'hero-idle-0',
      'hero-idle-1',
      'hero-idle-2',
      'hero-idle-3',
      'hero-idle-0',
    ]);
    vi.useRealTimers();
  });
});
