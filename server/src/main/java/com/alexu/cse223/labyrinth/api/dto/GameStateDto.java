package com.alexu.cse223.labyrinth.api.dto;

import java.util.List;

import com.alexu.cse223.labyrinth.domain.model.GameStatus;
import com.alexu.cse223.labyrinth.domain.model.Score;

public record GameStateDto(String gameId, String levelId, GameStatus status, HeroDto hero, List<EnemyDto> enemies, List<GemDto> gems, HudDto hud, Score score) {};
