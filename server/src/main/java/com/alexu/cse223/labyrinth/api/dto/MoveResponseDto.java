package com.alexu.cse223.labyrinth.api.dto;

import java.util.List;

public record MoveResponseDto (GameStateDto state, List<EventDto> events) {};
