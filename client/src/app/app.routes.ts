import { Routes } from '@angular/router';
import { GameComponent } from './features/game/game';
import { Home } from './features/home/home';
import { Setup } from './features/setup/setup';

export const routes: Routes = [
  { path: '', component: Home },
  { path: 'setup', component: Setup },
  { path: 'game', component: GameComponent },
  { path: '**', redirectTo: '' },
];
