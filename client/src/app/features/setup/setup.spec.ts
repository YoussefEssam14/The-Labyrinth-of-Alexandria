import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { of, throwError } from 'rxjs';
import { vi } from 'vitest';

import { GameStateDto, MazeSummaryDto } from '../../core/api/dtos';
import { MazeApiService } from '../../core/api/services/maze-api.service';
import { AudioService } from '../../core/audio/audio.service';
import { GameFacadeService } from '../../core/state/game-facade.service';
import { Setup } from './setup';

describe('Setup', () => {
  let fixture: ComponentFixture<Setup>;
  let component: Setup;
  let mazeApi: { getAllMazes: ReturnType<typeof vi.fn> };
  let gameFacade: { startGame: ReturnType<typeof vi.fn> };
  let audio: { playSfx: ReturnType<typeof vi.fn> };
  let router: Router;

  const mazes: MazeSummaryDto[] = [
    { id: 1, name: 'Great Library', width: 12, height: 12 },
    { id: 2, name: 'Lighthouse', width: 16, height: 16 },
  ];

  const startedGame = { gameId: 'game-42' } as unknown as GameStateDto;

  beforeEach(async () => {
    mazeApi = { getAllMazes: vi.fn().mockReturnValue(of(mazes)) };
    gameFacade = { startGame: vi.fn().mockReturnValue(of(startedGame)) };
    audio = { playSfx: vi.fn() };

    await TestBed.configureTestingModule({
      imports: [Setup],
      providers: [
        provideRouter([]),
        { provide: MazeApiService, useValue: mazeApi },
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

  it('should load the maze catalogue on init', () => {
    expect(mazeApi.getAllMazes).toHaveBeenCalled();
    expect((component as any).mazes()).toEqual(mazes);
  });

  it('should not start a game when the form is invalid', () => {
    (component as any).submit();

    expect(gameFacade.startGame).not.toHaveBeenCalled();
    expect((component as any).form.touched).toBe(true);
  });

  it('should show the selected maze dimensions in the grid size row', () => {
    (component as any).form.controls.mazeIndex.setValue(1);

    expect((component as any).gridSizeLabel).toBe('16 × 16');
  });

  it('should play the UI click sound on setup interactions', () => {
    (component as any).playBlip();
    expect(audio.playSfx).toHaveBeenCalledWith('ui-blip');

    audio.playSfx.mockClear();
    (component as any).form.setValue({
      playerName: 'Alexandria',
      mazeIndex: 1,
      level: 'EASY',
      seed: null,
    });
    (component as any).submit();

    expect(audio.playSfx).toHaveBeenCalledWith('ui-blip');
  });

  it('should play a click and reload the catalogue on retry', () => {
    (component as any).retryMazes();

    expect(audio.playSfx).toHaveBeenCalledWith('ui-blip');
    expect(mazeApi.getAllMazes).toHaveBeenCalledTimes(2);
  });

  it('should start a game with the trimmed form values and open it', () => {
    (component as any).form.setValue({
      playerName: '  Alexandria  ',
      mazeIndex: 1,
      level: 'HARD',
      seed: null,
    });

    (component as any).submit();

    expect(gameFacade.startGame).toHaveBeenCalledWith({
      playerName: 'Alexandria',
      mazeId: 2,
      level: 'HARD',
      seed: null,
    });
    expect(router.navigate).toHaveBeenCalledWith(['/game'], {
      queryParams: { id: startedGame.gameId },
    });
  });

  it('should reject a whitespace-only explorer name', () => {
    (component as any).form.setValue({
      playerName: '   ',
      mazeIndex: 1,
      level: 'EASY',
      seed: null,
    });

    expect((component as any).playerName.hasError('required')).toBe(true);
    expect((component as any).form.valid).toBe(false);

    (component as any).submit();

    expect(gameFacade.startGame).not.toHaveBeenCalled();
  });

  it('should pick the exact maze when two mazes share a name', () => {
    (component as any).mazes.set([
      { id: 1, name: 'Twin Maze', width: 12, height: 12 },
      { id: 2, name: 'Twin Maze', width: 20, height: 20 },
    ]);

    (component as any).form.setValue({
      playerName: 'Alex',
      mazeIndex: 1,
      level: 'EASY',
      seed: null,
    });

    (component as any).submit();

    expect(gameFacade.startGame).toHaveBeenCalledWith({
      playerName: 'Alex',
      mazeId: 2,
      level: 'EASY',
      seed: null,
    });
    expect((component as any).gridSizeLabel).toBe('20 × 20');
  });

  it('should report an error when the catalogue cannot be loaded', () => {
    mazeApi.getAllMazes.mockReturnValue(throwError(() => new Error('offline')));

    (component as any).loadMazes();

    expect((component as any).mazeError()).toContain('Could not load the maze catalogue');
    expect((component as any).loadingMazes()).toBe(false);
  });

  it('should offer Retry and Back-to-home actions when the catalogue fails', () => {
    mazeApi.getAllMazes.mockReturnValue(throwError(() => new Error('offline')));
    (component as any).loadMazes();
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    const retry = el.querySelector('.status-actions .btn--retry') as HTMLButtonElement | null;
    const back = el.querySelector('.status-actions .btn--back') as HTMLAnchorElement | null;

    expect(retry).not.toBeNull();
    expect(retry?.textContent?.trim()).toBe('Retry');
    expect(back).not.toBeNull();
    expect(back?.textContent?.trim()).toBe('Back to home');
    expect(back?.getAttribute('href')).toBe('/');

    const callsBefore = mazeApi.getAllMazes.mock.calls.length;
    retry?.click();
    expect(mazeApi.getAllMazes.mock.calls.length).toBe(callsBefore + 1);
  });
});
