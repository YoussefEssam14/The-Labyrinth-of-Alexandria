import { GameStatus } from '../../../shared/models';
import { EnemyDto } from './enemy.dto';
import { EventDto } from './event.dto';
import { GemDto } from './gem.dto';
import { HeroDto } from './hero.dto';
import { HudDto } from './hud.dto';
import { Score } from '../../../shared/models/score';

export interface GameStateDto {
  gameId: string;
  levelId: string;
  status: GameStatus;
  hero: HeroDto;
  enemies: EnemyDto[];
  gems: GemDto[];
  hud: HudDto;
  events: EventDto[];
  score: Score | null;
}
