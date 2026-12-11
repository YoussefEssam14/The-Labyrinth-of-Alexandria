import { Component, input } from '@angular/core';

/**
 * HUD (Heads-Up Display) Component
 * 
 * Displays game stats like health, score, etc.
 */
@Component({
  selector: 'app-hud',
  standalone: true,
  template: `
    <div class="hud">
      <p>HUD Component - Add your stats here</p>
    </div>
  `,
  styles: `
    .hud {
      padding: 1rem;
      background: rgba(0, 0, 0, 0.5);
      color: white;
    }
  `
})
export class Hud {
  // Add your HUD inputs and logic here
}
