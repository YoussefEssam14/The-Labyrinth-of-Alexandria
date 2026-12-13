package com.alexu.cse223.labyrinth.api.dto;

import java.util.Map;

/**
 * Serialized representation of a domain event emitted during a turn.
 *
 * @param type   event discriminator string (for example {@code HERO_MOVED} or {@code LIFE_LOST})
 * @param gameId unique identifier of the game session
 * @param turn   turn number on which the event occurred
 * @param data   event-specific attributes keyed by name
 */
public record EventDto(String type, String gameId, int turn, Map<String, Object> data) {}
