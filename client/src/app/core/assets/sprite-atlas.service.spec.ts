import { TestBed } from '@angular/core/testing';
import { SpriteAtlasService } from './sprite-atlas.service';

describe('SpriteAtlasService', () => {
  let service: SpriteAtlasService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(SpriteAtlasService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('should compute pixel and percentage positions for a known frame', () => {
    const frame = service.getFrame('tile-exit');
    expect(frame.imageUrl).toBe('assets/sprites/tiles.png');
    expect(frame.backgroundPosition).toBe('-1440px -0px');
    expect(frame.backgroundSize).toBe('400% 400%');
    expect(frame.backgroundPositionPercent).toBe('100% 0%');
  });

  it('should fall back to tile-floor for unknown frame keys', () => {
    expect(service.hasFrame('non-existent')).toBe(false);
    expect(service.getFrame('non-existent')).toEqual(service.getFrame('tile-floor'));
  });

  it('should map exit bearing degrees to 16 compass sectors', () => {
    expect(service.getCompassFrame(0)).toEqual(service.getFrame('compass-0'));
    expect(service.getCompassFrame(90)).toEqual(service.getFrame('compass-4'));
    expect(service.getCompassFrame(360)).toEqual(service.getFrame('compass-0'));
    expect(service.getCompassFrame(-45)).toEqual(service.getFrame('compass-14'));
  });
});
