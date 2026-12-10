package com.alexu.cse223.labyrinth.api.dto;

/**
 * Request body for creating a new game session via {@code POST /api/games}.
 *
 * @param playerName optional display name of the player (defaults when {@code null})
 * @param mazeId     numeric identifier of the chosen maze
 * @param level      difficulty level identifier (for example {@code EASY}, {@code MEDIUM}, or {@code HARD})
 * @param seed       optional deterministic PRNG seed; randomized when {@code null}
 */
public record StartGameRequestDto(String playerName, int mazeId, String level, Long seed) {}
