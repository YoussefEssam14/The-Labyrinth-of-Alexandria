package com.alexu.cse223.labyrinth.domain.events;

/**
 * Reasons why the hero can lose a life during a game session, recorded in {@link LifeLostEvent}.
 */
public enum LifeLossCause {
    ENEMY_CONTACT,
    WELL
}
