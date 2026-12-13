import { HttpErrorResponse } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { vi } from 'vitest';

import { GameStateDto } from '../../core/api/dtos';
import { GameFacadeService } from '../../core/state/game-facade.service';
import { Home } from './home';

describe('Home', () => {
  let component: Home;
  let fixture: ComponentFixture<Home>;
  let router: Router;
  let gameFacade: { loadGame: ReturnType<typeof vi.fn> };

  beforeEach(async () => {
    localStorage.clear();
    vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue(undefined);
    gameFacade = { loadGame: vi.fn() };

    await TestBed.configureTestingModule({
      imports: [Home],
      providers: [
        provideRouter([]),
        { provide: GameFacadeService, useValue: gameFacade },
      ],
    }).compileComponents();

    router = TestBed.inject(Router);
    fixture = TestBed.createComponent(Home);
    component = fixture.componentInstance;
    fixture.detectChanges();
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should render NEW GAME, CONTINUE, and OPTIONS buttons', () => {
    const buttons = Array.from(
      (fixture.nativeElement as HTMLElement).querySelectorAll('.menu .btn'),
    ).map((el) => el.textContent?.trim());

    expect(buttons).toEqual(['NEW GAME', 'CONTINUE', 'OPTIONS', 'CREDITS']);
  });

  it('should verify Game ID through the facade and route to /game when valid', () => {
    const navigateSpy = vi.spyOn(router, 'navigate').mockResolvedValue(true);
    gameFacade.loadGame.mockReturnValue(
      of({ gameId: 'abc-42', status: 'IN_PROGRESS' } as unknown as GameStateDto),
    );
    const el = fixture.nativeElement as HTMLElement;
    (el.querySelectorAll('.menu .btn')[1] as HTMLButtonElement).click();
    fixture.detectChanges();

    (el.querySelector('.continue-ok') as HTMLButtonElement).click();
    fixture.detectChanges();
    expect(el.querySelector('.continue-error')?.textContent).toContain('Game ID');
    expect(navigateSpy).not.toHaveBeenCalled();

    const input = el.querySelector('.continue-input') as HTMLInputElement;
    input.value = 'abc-42';
    input.dispatchEvent(new Event('input'));
    (el.querySelector('.continue-ok') as HTMLButtonElement).click();
    fixture.detectChanges();

    expect(gameFacade.loadGame).toHaveBeenCalledWith('abc-42');
    expect(navigateSpy).toHaveBeenCalledWith(['/game'], { queryParams: { id: 'abc-42' } });
    expect(el.querySelector('.continue-modal')).toBeNull();
  });

  it('should keep the modal open and show an error when Game ID is not found', () => {
    const navigateSpy = vi.spyOn(router, 'navigate').mockResolvedValue(true);
    gameFacade.loadGame.mockReturnValue(
      throwError(
        () =>
          new HttpErrorResponse({
            status: 404,
            statusText: 'Not Found',
            error: { status: 404, error: 'Not Found', message: 'Game not found' },
          }),
      ),
    );
    const el = fixture.nativeElement as HTMLElement;
    (el.querySelectorAll('.menu .btn')[1] as HTMLButtonElement).click();
    fixture.detectChanges();

    const input = el.querySelector('.continue-input') as HTMLInputElement;
    input.value = 'bad-id';
    input.dispatchEvent(new Event('input'));
    (el.querySelector('.continue-ok') as HTMLButtonElement).click();
    fixture.detectChanges();

    expect(gameFacade.loadGame).toHaveBeenCalledWith('bad-id');
    expect(navigateSpy).not.toHaveBeenCalled();
    expect(el.querySelector('.continue-modal')).not.toBeNull();
    expect(el.querySelector('.continue-error')?.textContent).toContain('Game not found');
  });

  it('should clear the typed Game ID when the continue window is closed', () => {
    const el = fixture.nativeElement as HTMLElement;
    const continueBtn = el.querySelectorAll('.menu .btn')[1] as HTMLButtonElement;
    continueBtn.click();
    fixture.detectChanges();

    const input = el.querySelector('.continue-input') as HTMLInputElement;
    input.value = 'temp-id';
    input.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    (el.querySelector('.continue-cancel') as HTMLButtonElement).click();
    fixture.detectChanges();
    expect(el.querySelector('.continue-modal')).toBeNull();

    continueBtn.click();
    fixture.detectChanges();
    const reopenedInput = el.querySelector('.continue-input') as HTMLInputElement;
    expect(reopenedInput.value).toBe('');
  });

  it('should open and close the options modal and toggle music/sfx', () => {
    const el = fixture.nativeElement as HTMLElement;
    const optionsBtn = el.querySelectorAll('.menu .btn')[2] as HTMLButtonElement;
    optionsBtn.click();
    fixture.detectChanges();

    const switches = el.querySelectorAll('.options .toggle');
    expect(switches.length).toBe(3);

    (switches[0] as HTMLButtonElement).click();
    fixture.detectChanges();
    expect(switches[0].getAttribute('aria-checked')).toBe('false');

    const okBtn = el.querySelector('.opt-ok') as HTMLButtonElement;
    okBtn.click();
    fixture.detectChanges();
    expect(el.querySelector('.options')).toBeNull();
  });
});
