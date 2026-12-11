package com.alexu.cse223.labyrinth.api.dto;

import java.util.List;

import com.alexu.cse223.labyrinth.domain.model.GameStatus;
import com.alexu.cse223.labyrinth.domain.model.Score;

/**
 * Full REST snapshot of a game session returned by game lifecycle endpoints.
 *
 * @param gameId  unique identifier of the game session
 * @param levelId active difficulty level identifier
 * @param status  current game lifecycle status
 * @param hero    hero state projection
 * @param enemies active patrolling enemies
 * @param gems    uncollected gems currently on the board
 * @param hud     projected HUD summary
 * @param score   final score summary when finished, or {@code null} while {@code IN_PROGRESS}
 */
public record GameStateDto(String gameId, String levelId, GameStatus status, HeroDto hero, List<EnemyDto> enemies, List<GemDto> gems, HudDto hud, Score score) {};
