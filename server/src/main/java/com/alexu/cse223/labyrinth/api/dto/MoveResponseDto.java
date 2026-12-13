package com.alexu.cse223.labyrinth.api.dto;

import java.util.List;

/**
 * Response payload returned after processing a single turn via {@code POST /api/games/{id}/moves}.
 *
 * @param state  updated {@link GameStateDto} after the turn resolves
 * @param events ordered list of {@link EventDto} objects emitted during the turn
 */
public record MoveResponseDto(GameStateDto state, List<EventDto> events) {}
