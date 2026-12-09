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

  it('should resolve frames for any of the four maze themes', () => {
    service.setTheme('pharaonic');
    const pharaonicTile = service.getFrame('tile-wall');
    expect(pharaonicTile.imageUrl).toBe('assets/themes/pharaonic/sprites.png');
    expect(pharaonicTile.backgroundPosition).toBe('-128px -1536px');
    expect(pharaonicTile.backgroundSize).toBe('1600% 1600%');

    const greekHero = service.getFrame('hero-down-2', 'greek');
    expect(greekHero.imageUrl).toBe('assets/themes/greek/sprites.png');
    expect(greekHero.backgroundPosition).toBe('-256px -0px');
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
