import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { of } from 'rxjs';
import { vi } from 'vitest';

import { GameStateDto, MazeSummaryDto } from '../../core/api/dtos';
import { MazeApiService } from '../../core/api/services/maze-api.service';
import { AudioService } from '../../core/audio/audio.service';
import { GameFacadeService } from '../../core/state/game-facade.service';
import { Setup } from './setup';

const MOCK_MAZES: MazeSummaryDto[] = [
  { id: 1, name: 'WWI Trenches', width: 12, height: 12 },
  { id: 2, name: 'Alexandria Library', width: 12, height: 12 },
  { id: 3, name: 'Pharaonic Tomb', width: 12, height: 12 },
  { id: 4, name: 'Greek Labyrinth', width: 12, height: 12 },
];

describe('Setup', () => {
  let fixture: ComponentFixture<Setup>;
  let component: Setup;
  let gameFacade: { startGame: ReturnType<typeof vi.fn> };
  let mazeApi: { getAllMazes: ReturnType<typeof vi.fn>; getLevels: ReturnType<typeof vi.fn> };
  let audio: { playSfx: ReturnType<typeof vi.fn> };
  let router: Router;

  const startedGame = { gameId: 'game-42' } as unknown as GameStateDto;

  beforeEach(async () => {
    gameFacade = { startGame: vi.fn().mockReturnValue(of(startedGame)) };
    mazeApi = {
      getAllMazes: vi.fn().mockReturnValue(of(MOCK_MAZES)),
      getLevels: vi.fn().mockReturnValue(of(['EASY', 'MEDIUM', 'HARD'])),
    };
    audio = { playSfx: vi.fn() };

    await TestBed.configureTestingModule({
      imports: [Setup],
      providers: [
        provideRouter([]),
        { provide: GameFacadeService, useValue: gameFacade },
        { provide: MazeApiService, useValue: mazeApi },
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

  it('should expose the mazes fetched from the server', () => {
    expect((component as any).mazes()).toEqual(MOCK_MAZES);
    expect((component as any).mazes().length).toBe(4);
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
      MOCK_MAZES.map((maze) => maze.name),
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
