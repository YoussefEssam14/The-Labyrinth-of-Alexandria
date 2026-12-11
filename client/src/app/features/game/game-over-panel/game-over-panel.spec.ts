import { ComponentFixture, TestBed } from '@angular/core/testing';

import { SpriteAtlasService } from '../../../core/assets/sprite-atlas.service';
import { GameOverPanel } from './game-over-panel';

describe('GameOverPanel', () => {
  let component: GameOverPanel;
  let fixture: ComponentFixture<GameOverPanel>;
  let atlas: SpriteAtlasService;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [GameOverPanel],
    }).compileComponents();

    fixture = TestBed.createComponent(GameOverPanel);
    component = fixture.componentInstance;
    atlas = TestBed.inject(SpriteAtlasService);
  });

  it('should stay hidden while game is IN_PROGRESS', () => {
    fixture.componentRef.setInput('status', 'IN_PROGRESS');
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('.panel-backdrop')).toBeNull();
  });

  it('should render score and themed banner when WON across themes', () => {
    atlas.setTheme('pharaonic');
    fixture.componentRef.setInput('status', 'WON');
    fixture.componentRef.setInput('score', {
      gemsCollected: 4,
      turns: 15,
      livesRemaining: 2,
      elapsed: 42,
    });
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('.panel-backdrop')).not.toBeNull();
    expect(el.textContent).toContain('4');
    expect(el.textContent).toContain('15');
    expect(el.textContent).toContain('2');
    expect(el.textContent).toContain('42s');

    const banner = el.querySelector('.panel-banner') as HTMLElement;
    expect(banner.style.backgroundPosition).toBe('0% 0%');

    atlas.setTheme('wwi');
    fixture.componentRef.setInput('status', 'LOST');
    fixture.detectChanges();
    expect(banner.style.backgroundPosition).toBe('100% 100%');
  });

  it('should emit restart and exit on banner hitbox clicks', () => {
    fixture.componentRef.setInput('status', 'LOST');
    fixture.detectChanges();

    let restarted = false;
    let exited = false;
    component.restart.subscribe(() => (restarted = true));
    component.exit.subscribe(() => (exited = true));

    const el = fixture.nativeElement as HTMLElement;
    (el.querySelector('.hitbox--restart') as HTMLButtonElement).click();
    (el.querySelector('.hitbox--menu') as HTMLButtonElement).click();

    expect(restarted).toBe(true);
    expect(exited).toBe(true);
  });
});
