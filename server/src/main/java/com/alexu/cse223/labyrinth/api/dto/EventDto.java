package com.alexu.cse223.labyrinth.api.dto;

import java.util.Map;

public record EventDto(String type, String gameId, int turn, Map<String, Object> data) {}
