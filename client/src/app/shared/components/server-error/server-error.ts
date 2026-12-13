import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';

/**
 * @brief Full-screen overlay shown when the backend server is unreachable.
 */
@Component({
  selector: 'app-server-error',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="server-error-overlay" role="alertdialog" aria-modal="true" aria-labelledby="server-err-title">
      <div class="server-error-card">
        <span class="err-badge" aria-hidden="true">!</span>
        <h2 id="server-err-title">{{ title() }}</h2>
        <p>{{ message() }}</p>
        <div class="err-actions">
          <button type="button" class="err-btn err-btn--primary" (click)="retry.emit()">
            Retry
          </button>
          <button type="button" class="err-btn" (click)="mainMenu.emit()">
            Main Menu
          </button>
        </div>
      </div>
    </div>
  `,
  styles: `
    .server-error-overlay {
      position: fixed;
      inset: 0;
      z-index: 900;
      display: grid;
      place-items: center;
      padding: 1.5rem;
      background: rgba(8, 6, 4, 0.86);
      backdrop-filter: blur(4px);
      font-family: 'Palatino Linotype', 'Book Antiqua', Palatino, Georgia, serif;
    }

    .server-error-card {
      width: min(440px, 92vw);
      padding: 1.75rem 1.5rem;
      text-align: center;
      background: linear-gradient(180deg, #1b1610 0%, #0f0c08 100%);
      border: 2px solid #9d7635;
      border-top-color: #e2ba6a;
      border-radius: 8px;
      box-shadow:
        0 0 0 1px #000,
        0 18px 42px rgba(0, 0, 0, 0.85);
      color: #f6dfaa;
    }

    .err-badge {
      display: inline-grid;
      place-items: center;
      width: 2.5rem;
      height: 2.5rem;
      margin-bottom: 0.75rem;
      border-radius: 50%;
      border: 2px solid #d45b4a;
      background: rgba(160, 42, 30, 0.25);
      color: #ff9b8c;
      font-family: 'Courier New', monospace;
      font-size: 1.25rem;
      font-weight: 700;
    }

    h2 {
      margin: 0 0 0.5rem;
      font-size: 1.25rem;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      color: #ffe6a8;
    }

    p {
      margin: 0 0 1.25rem;
      font-size: 0.92rem;
      line-height: 1.5;
      color: #cbb587;
    }

    .err-actions {
      display: flex;
      justify-content: center;
      gap: 0.75rem;
    }

    .err-btn {
      padding: 0.55rem 1.2rem;
      border: 1px solid #8a662b;
      border-top-color: #c99e4e;
      border-radius: 5px;
      background: linear-gradient(180deg, #2d2012, #171009);
      color: #f6dfaa;
      font-family: 'Courier New', monospace;
      font-size: 0.82rem;
      font-weight: 700;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      cursor: pointer;
      transition: filter 0.12s ease, transform 0.08s ease;
    }

    .err-btn--primary {
      border-color: #c99738;
      border-top-color: #f2cf66;
      background: linear-gradient(180deg, #54391b, #2b1b0c);
      color: #fff3d0;
    }

    .err-btn:hover {
      filter: brightness(1.18);
    }

    .err-btn:active {
      transform: translateY(1px);
    }
  `,
})
export class ServerErrorComponent {
  readonly title = input<string>('Server Unavailable');
  readonly message = input<string>(
    'Unable to reach the Labyrinth server. Please check that the backend is running and try again.',
  );
  readonly retry = output<void>();
  readonly mainMenu = output<void>();
}
