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
      'hero-down-0',
      'hero-down-1',
      'hero-down-2',
      'hero-down-3',
      'hero-down-0',
    ]);
    vi.useRealTimers();
  });
});
