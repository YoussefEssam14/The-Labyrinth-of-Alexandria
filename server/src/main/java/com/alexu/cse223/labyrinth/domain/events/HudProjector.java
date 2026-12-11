package com.alexu.cse223.labyrinth.domain.events;

import java.util.Objects;

import com.alexu.cse223.labyrinth.domain.model.Maze;
import com.alexu.cse223.labyrinth.domain.model.Position;

public class HudProjector implements GameObserver {
    private final Maze maze;
    private final HudSnapshot snapshot;

    /**
     * Creates a HUD projector for the given maze and initializes the starting HUD snapshot,
     * including the initial bearing toward the nearest exit.
     *
     * @param maze            the maze layout used to locate exits and compute bearings
     * @param initialLives    the hero's starting number of lives
     * @param initialPosition the hero's starting position in the maze
     * @param levelId         the identifier of the active difficulty level
     * @throws NullPointerException if {@code maze} is {@code null}
     */
    public HudProjector(Maze maze, int initialLives, Position initialPosition, String levelId) {
        this.maze = Objects.requireNonNull(maze, "maze must not be null");
        this.snapshot = new HudSnapshot(initialLives, initialPosition, levelId, bearingToNearestExit(initialPosition));
    }

    /**
     * Creates a projector that updates {@code snapshot} in place from incoming events,
     * using {@code maze} for entrance respawns and nearest-exit bearings.
     * Assumes {@code maze} has a valid entrance and at least one exit.
     *
     * @param maze     validated {@link Maze} layout
     * @param snapshot mutable {@link HudSnapshot} updated by this projector
     * @throws NullPointerException if {@code maze} or {@code snapshot} is {@code null}
     */
    public HudProjector(Maze maze, HudSnapshot snapshot) {
        this.maze = Objects.requireNonNull(maze, "maze must not be null");
        this.snapshot = Objects.requireNonNull(snapshot, "snapshot must not be null");
    }

    /**
     * Updates {@code snapshot} from an already-resolved event without re-checking game rules.
     * Advances {@code turn} on every event; moves and teleports update {@code position} and
     * exit bearing; gem pickups apply capped {@code livesAfter} and increment gems; life loss
     * resets {@code position} to the entrance even at {@code 0} lives; terminal or unknown
     * events leave other fields unchanged.
     *
     * @param event resolved domain event
     * @throws NullPointerException if {@code event} is {@code null}
     */
    @Override
    public void onEvent(GameEvent event) {
        Objects.requireNonNull(event, "event must not be null");
        snapshot.setTurn(event.turn());

        if (event instanceof HeroMovedEvent moved) {
            Position pos = moved.to();
            snapshot.setPosition(pos);
            snapshot.setExitBearingDegrees(bearingToNearestExit(pos));
        } else if (event instanceof TeleportedThroughLoopholeEvent teleported) {
            Position pos = teleported.to();
            snapshot.setPosition(pos);
            snapshot.setExitBearingDegrees(bearingToNearestExit(pos));
        } else if (event instanceof GemCollectedEvent gemCollected) {
            snapshot.setLives(gemCollected.livesAfter());
            snapshot.setGemsCollected(snapshot.getGemsCollected() + 1);
        } else if (event instanceof LifeLostEvent lifeLost) {
            Position entrance = maze.getEntrance();
            snapshot.setLives(lifeLost.livesRemaining());
            snapshot.setPosition(entrance);
            snapshot.setExitBearingDegrees(bearingToNearestExit(entrance));
        }
    }

    /**
     * Returns the live {@link HudSnapshot} maintained by this projector.
     * External callers should treat it as read-only so HUD state stays synchronized with events.
     *
     * @return current projected {@link HudSnapshot}
     */
    public HudSnapshot snapshot() {
        return snapshot;
    }

    /**
     * Computes the clockwise compass bearing in {@code [0.0, 360.0)} from {@code from}
     * to the nearest exit ({@code 0.0} = right, {@code 90.0} = down,
     * {@code 180.0} = left, {@code 270.0} = up).
     *
     * @param from hero's current {@link Position}
     * @return clockwise angle in degrees within {@code [0.0, 360.0)}
     */
    private double bearingToNearestExit(Position from) {
        Position exit = maze.nearestExit(from);
        double dx = exit.getX() - from.getX();
        double dy = exit.getY() - from.getY();
        return (Math.toDegrees(Math.atan2(dy, dx)) + 360.0) % 360.0;
    }
}