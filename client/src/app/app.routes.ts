import { Routes } from '@angular/router';
import { Game } from './features/game/game';
import { Home } from './features/home/home';
import { Setup } from './features/setup/setup';

export const routes: Routes = [
  { path: '', component: Home },
  { path: 'setup', component: Setup },
  { path: 'game', component: Game },
  { path: '**', redirectTo: '' },
];
