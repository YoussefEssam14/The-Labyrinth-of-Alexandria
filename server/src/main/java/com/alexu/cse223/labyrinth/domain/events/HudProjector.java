package com.alexu.cse223.labyrinth.domain.events;

import java.util.Objects;

import com.alexu.cse223.labyrinth.domain.model.Maze;
import com.alexu.cse223.labyrinth.domain.model.Position;

/**
 * {@link GameObserver} implementation that projects resolved {@link GameEvent} notifications
 * into an updated {@link HudSnapshot}, tracking hero lives, position, turn count, gems
 * collected, and compass bearing toward the nearest {@link Maze} exit.
 */
public class HudProjector implements GameObserver {
    private final Maze maze;
    private HudSnapshot snapshot;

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
     * Projects a new {@link HudSnapshot} from an already-resolved event without re-checking game rules.
     * Updates {@code turn} to the event's turn; moves and teleports update {@code position} and
     * exit bearing; gem pickups apply capped {@code livesAfter} and increment gems; life loss
     * resets {@code position} to the entrance even at {@code 0} lives; terminal or unknown
     * events preserve all other fields.
     *
     * @param event resolved domain event
     * @throws NullPointerException if {@code event} is {@code null}
     */
    @Override
    public void onEvent(GameEvent event) {
        Objects.requireNonNull(event, "event must not be null");

        if (event instanceof HeroMovedEvent moved) {
            snapshot = new HudSnapshot(snapshot.getLives(), moved.to(), event.turn(), snapshot().getGemsCollected(),  snapshot.getLevelId(), bearingToNearestExit(moved.to()));
        } else if (event instanceof TeleportedThroughLoopholeEvent teleported) {
            snapshot = new HudSnapshot(snapshot.getLives(), teleported.to(), event.turn(), snapshot().getGemsCollected(), snapshot.getLevelId(), bearingToNearestExit(teleported.to()));
        } else if (event instanceof GemCollectedEvent gemCollected) {
            snapshot = new HudSnapshot(gemCollected.livesAfter(), snapshot.getPosition(), event.turn(), snapshot().getGemsCollected() + 1, snapshot().getLevelId(), snapshot.getExitBearingDegrees());
        } else if (event instanceof LifeLostEvent lifeLost) {
             snapshot = new HudSnapshot(lifeLost.livesRemaining(), maze.getEntrance(), event.turn(), snapshot().getGemsCollected(), snapshot().getLevelId(), bearingToNearestExit(maze.getEntrance()));
        } else {
            snapshot = new HudSnapshot(snapshot.getLives(), snapshot.getPosition(), event.turn(), snapshot().getGemsCollected(), snapshot().getLevelId(), snapshot.getExitBearingDegrees());
        }
    }

    /**
     * Returns the latest immutable {@link HudSnapshot} projected by this projector.
     *
     * @return current {@link HudSnapshot}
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