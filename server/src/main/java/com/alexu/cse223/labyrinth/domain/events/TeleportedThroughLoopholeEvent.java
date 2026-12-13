package com.alexu.cse223.labyrinth.domain.events;

import com.alexu.cse223.labyrinth.domain.model.Position;

/**
 * {@link GameEvent} published when the hero steps onto a loophole cell and is teleported to
 * its paired {@link Position}.
 *
 * @param gameId unique identifier of the game session
 * @param turn   turn number on which the teleportation occurred
 * @param from   entry loophole {@link Position} stepped onto by the hero
 * @param to     paired destination {@link Position} where the hero emerged
 */
public record TeleportedThroughLoopholeEvent(String gameId, int turn, Position from, Position to) implements GameEvent {}