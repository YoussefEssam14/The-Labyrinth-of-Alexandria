import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { of } from 'rxjs';
import { vi } from 'vitest';

import { GameStateDto } from '../../core/api/dtos';
import { AudioService } from '../../core/audio/audio.service';
import { THEME_MAZES } from '../../core/assets/maze-theme';
import { GameFacadeService } from '../../core/state/game-facade.service';
import { Setup } from './setup';

describe('Setup', () => {
  let fixture: ComponentFixture<Setup>;
  let component: Setup;
  let gameFacade: { startGame: ReturnType<typeof vi.fn> };
  let audio: { playSfx: ReturnType<typeof vi.fn> };
  let router: Router;

  const startedGame = { gameId: 'game-42' } as unknown as GameStateDto;

  beforeEach(async () => {
    gameFacade = { startGame: vi.fn().mockReturnValue(of(startedGame)) };
    audio = { playSfx: vi.fn() };

    await TestBed.configureTestingModule({
      imports: [Setup],
      providers: [
        provideRouter([]),
        { provide: GameFacadeService, useValue: gameFacade },
        { provide: AudioService, useValue: audio },
      ],
    }).compileComponents();

    router = TestBed.inject(Router);
    vi.spyOn(router, 'navigate').mockResolvedValue(true);

    fixture = TestBed.createComponent(Setup);
    component = fixture.componentInstance;
    fixture.detectChanges();
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should expose the four hard-coded theme expeditions', () => {
    expect((component as any).mazes).toEqual(THEME_MAZES);
    expect((component as any).mazes.length).toBe(4);
    expect((component as any).mazes.map((m: { theme: string }) => m.theme)).toEqual([
      'wwi',
      'alexandria',
      'pharaonic',
      'greek',
    ]);
  });

  it('should show the selected maze dimensions in the grid size row', () => {
    (component as any).form.controls.mazeId.setValue(4);
    expect((component as any).gridSizeLabel).toBe('12 × 12');
  });

  it('should play the UI click sound when the maze picker changes', () => {
    const el = fixture.nativeElement as HTMLElement;
    const select = el.querySelector<HTMLSelectElement>('#maze');
    expect(select).toBeTruthy();

    select!.dispatchEvent(new Event('change'));

    expect(audio.playSfx).toHaveBeenCalledWith('ui-blip');
  });

  it('should render the four themes as a name-only dropdown', () => {
    const el = fixture.nativeElement as HTMLElement;
    const select = el.querySelector<HTMLSelectElement>('#maze');

    expect(select).toBeTruthy();
    expect(el.querySelector('.theme-card')).toBeNull();
    expect(el.querySelector('#maze img')).toBeNull();
    expect([...select!.options].map((o) => o.textContent?.trim())).toEqual(
      THEME_MAZES.map((maze) => maze.name),
    );
  });

  it('should start a game with the selected maze and difficulty, then open it', () => {
    (component as any).form.controls.mazeId.setValue(3);
    (component as any).form.controls.level.setValue('HARD');
    (component as any).form.controls.seed.setValue(99);

    (component as any).submit();

    expect(gameFacade.startGame).toHaveBeenCalledWith({
      mazeId: 3,
      level: 'HARD',
      seed: 99,
    });
    expect(router.navigate).toHaveBeenCalledWith(['/game'], {
      queryParams: { id: startedGame.gameId },
    });
  });

  it('should not submit while a request is already in flight', () => {
    (component as any).submitting.set(true);
    (component as any).submit();
    expect(gameFacade.startGame).not.toHaveBeenCalled();
  });
});
