import { TestBed } from '@angular/core/testing';
import { MazeSpritesService } from './maze-sprites.service';

describe('MazeSpritesService', () => {
  let service: MazeSpritesService;

  beforeEach(() => {
    service = TestBed.inject(MazeSpritesService);
  });

  it('points at the sliced board art for each theme', () => {
    expect(service.artPath('greek', 'hero')).toBe('assets/themes/greek/board/hero.png');
    expect(service.artPath('wwi', 'enemy-3')).toBe('assets/themes/wwi/board/enemy-3.png');
  });

  it('paints walls from the painted wall sprite over a dark mortar colour', () => {
    const style = service.tileStyle('alexandria', 'wall');

    expect(style['background-image']).toContain('assets/themes/alexandria/board/wall.png');
    expect(style['background-color']).toBe(service.wallColor('alexandria'));
  });

  it('paints empty floor cells with the flat theme colour', () => {
    const style = service.tileStyle('pharaonic', 'floor');

    expect(style['background-image']).toContain('repeating-conic-gradient');
    expect(style['background-color']).toBe(service.floorColor('pharaonic'));
  });

  it('dresses the exit with the entrance art plus a golden glow', () => {
    const style = service.tileStyle('greek', 'exit');

    expect(style['background-image']).toContain('assets/themes/greek/board/entrance.png');
    expect(style['filter']).toContain('drop-shadow');
  });

  it('keeps gems and characters on their theme paths', () => {
    expect(service.gemStyle('wwi')['background-image']).toContain(
      'assets/themes/greek/board/gem.png',
    );
    expect(service.characterStyle('pharaonic', 'enemy-2')['background-image']).toContain(
      'assets/themes/pharaonic/board/enemy-2.png',
    );
  });

  it('exposes a distinct accent per theme', () => {
    const accents = [
      service.accentColor('wwi'),
      service.accentColor('alexandria'),
      service.accentColor('pharaonic'),
      service.accentColor('greek'),
    ];

    expect(new Set(accents).size).toBe(4);
  });
});
