import { GameStatus } from './game-status';
import { Position } from './position';
import { Score } from './score';

export type LifeLossCause = 'ENEMY_CONTACT' | 'WELL';

export type GameEventType =
  | 'HERO_MOVED'
  | 'LIFE_LOST'
  | 'GEM_COLLECTED'
  | 'TELEPORTED_THROUGH_LOOPHOLE'
  | 'GAME_ENDED';

export interface BaseGameEvent {
  type: GameEventType;
  gameId: string;
  turn: number;
}

export interface HeroMovedEvent extends BaseGameEvent {
  type: 'HERO_MOVED';
  from: Position;
  to: Position;
}

export interface LifeLostEvent extends BaseGameEvent {
  type: 'LIFE_LOST';
  cause: LifeLossCause;
  livesRemaining: number;
}

export interface GemCollectedEvent extends BaseGameEvent {
  type: 'GEM_COLLECTED';
  position: Position;
  livesAfter: number;
}

export interface TeleportedThroughLoopholeEvent extends BaseGameEvent {
  type: 'TELEPORTED_THROUGH_LOOPHOLE';
  from: Position;
  to: Position;
}

export interface GameEndedEvent extends BaseGameEvent {
  type: 'GAME_ENDED';
  status: GameStatus;
  score: Score;
}

export interface UnknownGameEvent {
  type: string;
  gameId: string;
  turn: number;
  data: Record<string, unknown>;
}

export type GameEvent =
  | HeroMovedEvent
  | LifeLostEvent
  | GemCollectedEvent
  | TeleportedThroughLoopholeEvent
  | GameEndedEvent
  | UnknownGameEvent;
