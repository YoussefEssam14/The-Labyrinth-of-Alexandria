package com.alexu.cse223.labyrinth.api.dto;

public record StartGameRequestDto(String playerName, int mazeId, String level, Long seed) {}
