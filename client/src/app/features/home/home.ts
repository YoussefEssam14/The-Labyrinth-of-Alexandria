import { HttpErrorResponse } from '@angular/common/http';
import { Component, ElementRef, HostListener, OnInit, inject, signal, viewChild } from '@angular/core';
import { Router } from '@angular/router';
import { ErrorDto } from '../../core/api/dtos';
import { AudioService } from '../../core/audio/audio.service';
import { GameFacadeService } from '../../core/state/game-facade.service';

const ACTIVE_GAME_STORAGE_KEY = 'labyrinth_active_game_id';

@Component({
  imports: [],
  selector: 'app-home',
  styleUrl: './home.css',
  templateUrl: './home.html',
})
export class Home implements OnInit {
  private readonly router = inject(Router);
  private readonly gameFacade = inject(GameFacadeService);
  protected readonly audio = inject(AudioService);

  private readonly gameIdField = viewChild<ElementRef<HTMLInputElement>>('gameIdField');

  protected readonly showOptions = signal<boolean>(false);
  protected readonly showContinueDialog = signal<boolean>(false);
  protected readonly gameIdInput = signal<string>('');
  protected readonly continueError = signal<string | null>(null);
  protected readonly isCheckingGameId = signal<boolean>(false);
  protected readonly isFullscreen = signal<boolean>(false);

  ngOnInit(): void {
    this.syncFullscreenState();
  }

  @HostListener('document:fullscreenchange')
  protected onFullscreenChange(): void {
    this.syncFullscreenState();
  }

  @HostListener('document:keydown.escape')
  protected onEscape(): void {
    if (this.showOptions()) {
      this.closeOptions();
    } else if (this.showContinueDialog()) {
      this.closeContinueDialog();
    }
  }

  protected readonly showIntro = signal(false);
  protected readonly showCredits = signal(false);

  protected startNewExpedition(): void {
    this.audio.playSfx('ui-blip');
    this.showIntro.set(true);
  }

  protected skipIntro(): void {
    this.showIntro.set(false);
    void this.router.navigate(['/setup']);
  }

  protected openCredits(): void {
    this.audio.playSfx('ui-blip');
    this.showCredits.set(true);
  }

  protected closeCredits(): void {
    this.audio.playSfx('ui-blip');
    this.showCredits.set(false);
  }

  protected openContinueDialog(): void {
    this.audio.playSfx('ui-blip');
    this.gameIdInput.set(this.readSavedGameId() ?? '');
    this.continueError.set(null);
    this.showContinueDialog.set(true);
    setTimeout(() => this.gameIdField()?.nativeElement.focus());
  }

  protected closeContinueDialog(): void {
    this.audio.playSfx('ui-blip');
    this.gameIdInput.set('');
    this.continueError.set(null);
    this.isCheckingGameId.set(false);
    this.showContinueDialog.set(false);
  }

  protected onGameIdChange(value: string): void {
    this.gameIdInput.set(value);
    if (this.continueError()) {
      this.continueError.set(null);
    }
  }

  protected submitContinue(): void {
    if (this.isCheckingGameId()) {
      return;
    }
    const id = this.gameIdInput().trim();
    if (!id) {
      this.continueError.set('Please enter a valid Game ID.');
      return;
    }
    this.audio.playSfx('ui-blip');
    this.isCheckingGameId.set(true);
    this.continueError.set(null);

    this.gameFacade
      .loadGame(id)
      .subscribe({
      next: () => {
        this.isCheckingGameId.set(false);
        this.saveGameId(id);
        this.showContinueDialog.set(false);
        void this.router.navigate(['/game'], { queryParams: { id } });
      },
      error: (err: HttpErrorResponse) => {
        this.isCheckingGameId.set(false);
        const body = err.error as Partial<ErrorDto> | null;
        if (err.status === 0) {
          this.continueError.set('Unable to reach server. Please try again.');
        } else if (err.status === 404) {
          this.continueError.set(body?.message || 'Game ID not found.');
        } else {
          this.continueError.set(body?.message || 'Could not verify Game ID.');
        }
      },
    });
  }

  protected openOptions(): void {
    this.audio.playSfx('ui-blip');
    this.syncFullscreenState();
    this.showOptions.set(true);
  }

  protected closeOptions(): void {
    this.audio.playSfx('ui-blip');
    this.showOptions.set(false);
  }

  protected toggleFullscreen(): void {
    this.audio.playSfx('ui-blip');
    if (typeof document === 'undefined') {
      return;
    }
    if (!document.fullscreenElement) {
      const req = document.documentElement.requestFullscreen?.();
      if (req && typeof req.catch === 'function') {
        req.catch(() => undefined);
      }
      this.isFullscreen.set(true);
    } else {
      const exit = document.exitFullscreen?.();
      if (exit && typeof exit.catch === 'function') {
        exit.catch(() => undefined);
      }
      this.isFullscreen.set(false);
    }
  }

  private readSavedGameId(): string | null {
    try {
      const id = localStorage.getItem(ACTIVE_GAME_STORAGE_KEY);
      return id && id.trim().length > 0 ? id.trim() : null;
    } catch {
      return null;
    }
  }

  private saveGameId(id: string): void {
    try {
      localStorage.setItem(ACTIVE_GAME_STORAGE_KEY, id);
    } catch {
      // Ignore storage write errors.
    }
  }

  private syncFullscreenState(): void {
    if (typeof document !== 'undefined') {
      this.isFullscreen.set(Boolean(document.fullscreenElement));
    }
  }
}
