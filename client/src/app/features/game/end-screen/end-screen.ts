import { Component, input, output } from '@angular/core';

/**
 * End Screen Component
 * Shows victory or defeat screen at the end of the game
 */
@Component({
  selector: 'app-end-screen',
  standalone: true,
  template: `
    <div class="end-screen-overlay">
      <div class="end-screen-panel">
        <h1 class="result-title">{{ status() === 'WON' ? 'VICTORY' : 'DEFEAT' }}</h1>
        
        <div class="score-display">
          <p class="score-label">Final Score</p>
          <p class="score-value">{{ score() }}</p>
        </div>

        <div class="button-group">
          <button class="end-button" (click)="restart.emit()">
            Restart
          </button>
          <button class="end-button secondary" (click)="mainMenu.emit()">
            Main Menu
          </button>
        </div>
      </div>
    </div>
  `,
  styles: `
    .end-screen-overlay {
      position: fixed;
      inset: 0;
      background: rgba(0, 0, 0, 0.9);
      display: flex;
      align-items: center;
      justify-content: center;
      z-index: 200;
      backdrop-filter: blur(8px);
      animation: fadeIn 0.5s ease-out;
    }

    @keyframes fadeIn {
      from { opacity: 0; }
      to { opacity: 1; }
    }

    .end-screen-panel {
      background: linear-gradient(135deg, #3d2f1f 0%, #2d1f0f 100%);
      border: 4px solid #8a7355;
      border-radius: 16px;
      padding: 4rem 3rem;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 2rem;
      box-shadow: 0 12px 48px rgba(0, 0, 0, 0.9);
      animation: slideUp 0.6s ease-out;
    }

    @keyframes slideUp {
      from { transform: translateY(50px); opacity: 0; }
      to { transform: translateY(0); opacity: 1; }
    }

    .result-title {
      font-size: 3.5rem;
      color: #e8d5b7;
      margin: 0;
      letter-spacing: 6px;
      text-shadow: 3px 3px 8px rgba(0, 0, 0, 0.9);
      font-family: 'Cinzel', serif;
    }

    .score-display {
      text-align: center;
    }

    .score-label {
      font-size: 1.2rem;
      color: #c9a870;
      margin: 0 0 0.5rem 0;
      letter-spacing: 2px;
    }

    .score-value {
      font-size: 3rem;
      color: #ffd700;
      margin: 0;
      font-weight: bold;
      text-shadow: 0 0 20px rgba(255, 215, 0, 0.6);
    }

    .button-group {
      display: flex;
      gap: 1.5rem;
      margin-top: 1rem;
    }

    .end-button {
      padding: 1.2rem 2.5rem;
      background: linear-gradient(135deg, #5a4a35 0%, #3d2f1f 100%);
      border: 2px solid #8a7355;
      border-radius: 8px;
      color: #e8d5b7;
      font-size: 1.2rem;
      font-weight: 600;
      letter-spacing: 2px;
      cursor: pointer;
      transition: all 0.3s;
      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.6);
      font-family: 'Cinzel', serif;
    }

    .end-button:hover {
      background: linear-gradient(135deg, #6a5a45 0%, #4d3f2f 100%);
      transform: translateY(-3px);
      box-shadow: 0 8px 20px rgba(0, 0, 0, 0.8);
    }

    .end-button.secondary {
      background: linear-gradient(135deg, #3d2f1f 0%, #2d1f0f 100%);
    }

    .end-button.secondary:hover {
      background: linear-gradient(135deg, #4d3f2f 0%, #3d2f1f 100%);
    }
  `
})
export class EndScreen {
  readonly status = input.required<string>();
  readonly score = input.required<number>();
  
  readonly restart = output<void>();
  readonly mainMenu = output<void>();
}
