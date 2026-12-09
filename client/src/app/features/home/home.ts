import { Component, ElementRef, HostListener, OnInit, inject, signal, viewChild } from '@angular/core';
import { Router } from '@angular/router';
import { AudioService } from '../../core/audio/audio.service';

const ACTIVE_GAME_STORAGE_KEY = 'labyrinth_active_game_id';

@Component({
  imports: [],
  selector: 'app-home',
  styleUrl: './home.css',
  templateUrl: './home.html',
})
export class Home implements OnInit {
  private readonly router = inject(Router);
  protected readonly audio = inject(AudioService);

  private readonly gameIdField = viewChild<ElementRef<HTMLInputElement>>('gameIdField');

  protected readonly showOptions = signal<boolean>(false);
  protected readonly showContinueDialog = signal<boolean>(false);
  protected readonly gameIdInput = signal<string>('');
  protected readonly continueError = signal<string | null>(null);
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

  protected startNewExpedition(): void {
    this.audio.playSfx('gem-collect');
    void this.router.navigate(['/setup']);
  }

  protected openContinueDialog(): void {
    this.audio.playSfx('ui-blip');
    this.gameIdInput.set(this.readSavedGameId() ?? '');
    this.continueError.set(null);
    this.showContinueDialog.set(true);
    setTimeout(() => this.gameIdField()?.nativeElement.focus());
  }

  protected closeContinueDialog(): void {
    this.audio.playSfx('life-loss');
    this.gameIdInput.set('');
    this.continueError.set(null);
    this.showContinueDialog.set(false);
  }

  protected onGameIdChange(value: string): void {
    this.gameIdInput.set(value);
    if (this.continueError()) {
      this.continueError.set(null);
    }
  }

  protected submitContinue(): void {
    const id = this.gameIdInput().trim();
    if (!id) {
      this.continueError.set('Please enter a valid Game ID.');
      this.audio.playSfx('life-loss');
      return;
    }
    this.audio.playSfx('gem-collect');
    this.saveGameId(id);
    this.showContinueDialog.set(false);
    void this.router.navigate(['/game'], { queryParams: { id } });
  }

  protected openOptions(): void {
    this.audio.playSfx('ui-blip');
    this.syncFullscreenState();
    this.showOptions.set(true);
  }

  protected closeOptions(): void {
    this.audio.playSfx('life-loss');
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
