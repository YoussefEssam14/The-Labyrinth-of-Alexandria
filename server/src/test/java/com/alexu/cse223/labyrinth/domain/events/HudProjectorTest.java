package com.alexu.cse223.labyrinth.domain.events;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertSame;
import static org.junit.jupiter.api.Assertions.assertThrows;

import java.util.List;

import org.junit.jupiter.api.Test;

import com.alexu.cse223.labyrinth.domain.model.Cell;
import com.alexu.cse223.labyrinth.domain.model.GameStatus;
import com.alexu.cse223.labyrinth.domain.model.Maze;
import com.alexu.cse223.labyrinth.domain.model.Position;

class HudProjectorTest {
    private static final double DELTA = 1e-6;

    private record UnknownEvent(String gameId, int turn) implements GameEvent {
    }

    @Test
    void constructorRejectsNullArguments() {
        Maze maze = createMaze(new Position(0, 0), new Position(7, 0));
        HudSnapshot snapshot = new HudSnapshot(3, new Position(0, 0), "EASY", 0.0);

        assertThrows(NullPointerException.class, () -> new HudProjector(null, snapshot));
        assertThrows(NullPointerException.class, () -> new HudProjector(maze, null));
    }

    @Test
    void onEventRejectsNullEvent() {
        Maze maze = createMaze(new Position(0, 0), new Position(7, 0));
        HudSnapshot snapshot = new HudSnapshot(3, new Position(0, 0), "EASY", 0.0);
        HudProjector projector = new HudProjector(maze, snapshot);

        assertThrows(NullPointerException.class, () -> projector.onEvent(null));
    }

    @Test
    void heroMovedUpdatesTurnPositionAndCardinalBearings() {
        Position center = new Position(4, 4);

        // 0.0° = Right (+x)
        HudProjector rightProjector = new HudProjector(
                createMaze(center, new Position(7, 4)),
                new HudSnapshot(3, center, "EASY", 0.0));
        rightProjector.onEvent(new HeroMovedEvent("g1", 1, new Position(3, 4), center));
        assertEquals(1, rightProjector.snapshot().getTurn());
        assertEquals(center, rightProjector.snapshot().getPosition());
        assertEquals(0.0, rightProjector.snapshot().getExitBearingDegrees(), DELTA);

        // 90.0° = Down (+y)
        HudProjector downProjector = new HudProjector(
                createMaze(center, new Position(4, 7)),
                new HudSnapshot(3, center, "EASY", 0.0));
        downProjector.onEvent(new HeroMovedEvent("g1", 2, new Position(4, 3), center));
        assertEquals(90.0, downProjector.snapshot().getExitBearingDegrees(), DELTA);

        // 180.0° = Left (-x)
        HudProjector leftProjector = new HudProjector(
                createMaze(center, new Position(1, 4)),
                new HudSnapshot(3, center, "EASY", 0.0));
        leftProjector.onEvent(new HeroMovedEvent("g1", 3, new Position(5, 4), center));
        assertEquals(180.0, leftProjector.snapshot().getExitBearingDegrees(), DELTA);

        // 270.0° = Up (-y)
        HudProjector upProjector = new HudProjector(
                createMaze(center, new Position(4, 1)),
                new HudSnapshot(3, center, "EASY", 0.0));
        upProjector.onEvent(new HeroMovedEvent("g1", 4, new Position(4, 5), center));
        assertEquals(270.0, upProjector.snapshot().getExitBearingDegrees(), DELTA);
    }

    @Test
    void teleportedThroughLoopholeUpdatesTurnPositionAndNearestExitBearing() {
        Maze maze = createMaze(new Position(0, 0), new Position(0, 7), new Position(6, 2));
        HudSnapshot snapshot = new HudSnapshot(3, new Position(1, 1), "MEDIUM", 90.0);
        HudProjector projector = new HudProjector(maze, snapshot);

        Position destination = new Position(2, 2);
        projector.onEvent(new TeleportedThroughLoopholeEvent("g1", 5, new Position(1, 1), destination));
        snapshot = projector.snapshot();

        assertEquals(5, snapshot.getTurn());
        assertEquals(destination, snapshot.getPosition());
        assertEquals(0.0, snapshot.getExitBearingDegrees(), DELTA);
    }

    @Test
    void gemCollectedUpdatesTurnLivesAndIncrementsGemCount() {
        Position currentPos = new Position(3, 3);
        Maze maze = createMaze(new Position(0, 0), new Position(7, 3));
        HudSnapshot snapshot = new HudSnapshot(3, currentPos, 2, 1, "MEDIUM", 0.0);
        HudProjector projector = new HudProjector(maze, snapshot);

        projector.onEvent(new GemCollectedEvent("g1", 3, currentPos, 4));
        snapshot = projector.snapshot();

        assertEquals(3, snapshot.getTurn());
        assertEquals(4, snapshot.getLives());
        assertEquals(2, snapshot.getGemsCollected());
        assertEquals(currentPos, snapshot.getPosition());
    }

    @Test
    void lifeLostResetsPositionToEntranceAndRecalculatesBearing() {
        Position entrance = new Position(1, 1);
        Position exit = new Position(1, 6); // Straight down from entrance -> 90.0°
        Maze maze = createMaze(entrance, exit);

        HudSnapshot snapshot = new HudSnapshot(3, new Position(5, 4), 6, 2, "HARD", 180.0);
        HudProjector projector = new HudProjector(maze, snapshot);

        projector.onEvent(new LifeLostEvent("g1", 7, LifeLossCause.ENEMY_CONTACT, 2));
        snapshot = projector.snapshot();

        assertEquals(7, snapshot.getTurn());
        assertEquals(2, snapshot.getLives());
        assertEquals(entrance, snapshot.getPosition());
        assertEquals(90.0, snapshot.getExitBearingDegrees(), DELTA);
    }

    @Test
    void lifeLostAtZeroLivesStillResetsPositionToEntrance() {
        Position entrance = new Position(0, 0);
        Position exit = new Position(6, 0); // Straight right from entrance -> 0.0°
        Maze maze = createMaze(entrance, exit);

        HudSnapshot snapshot = new HudSnapshot(1, new Position(4, 4), 9, 0, "HARD", 225.0);
        HudProjector projector = new HudProjector(maze, snapshot);

        projector.onEvent(new LifeLostEvent("g1", 10, LifeLossCause.WELL, 0));
        snapshot = projector.snapshot();

        assertEquals(10, snapshot.getTurn());
        assertEquals(0, snapshot.getLives());
        assertEquals(entrance, snapshot.getPosition());
        assertEquals(0.0, snapshot.getExitBearingDegrees(), DELTA);
    }

    @Test
    void gameEndedUpdatesTurnWithoutModifyingOtherFields() {
        Position pos = new Position(4, 4);
        Maze maze = createMaze(new Position(0, 0), pos);
        HudSnapshot snapshot = new HudSnapshot(2, pos, 11, 3, "EASY", 0.0);
        HudProjector projector = new HudProjector(maze, snapshot);

        projector.onEvent(new GameEndedEvent("g1", 12, GameStatus.WON, null));
        snapshot = projector.snapshot();

        assertEquals(12, snapshot.getTurn());
        assertEquals(2, snapshot.getLives());
        assertEquals(pos, snapshot.getPosition());
        assertEquals(3, snapshot.getGemsCollected());
    }

    @Test
    void unknownEventUpdatesTurnOnly() {
        Position pos = new Position(2, 2);
        Maze maze = createMaze(new Position(0, 0), new Position(7, 2));
        HudSnapshot snapshot = new HudSnapshot(3, pos, 1, 0, "EASY", 0.0);
        HudProjector projector = new HudProjector(maze, snapshot);

        projector.onEvent(new UnknownEvent("g1", 2));
        snapshot = projector.snapshot();

        assertEquals(2, snapshot.getTurn());
        assertEquals(3, snapshot.getLives());
        assertEquals(pos, snapshot.getPosition());
        assertEquals(0, snapshot.getGemsCollected());
    }

    @Test
    void snapshotReturnsUnderlyingProjectedInstance() {
        Maze maze = createMaze(new Position(0, 0), new Position(1, 0));
        HudSnapshot snapshot = new HudSnapshot(3, new Position(0, 0), "EASY", 0.0);
        HudProjector projector = new HudProjector(maze, snapshot);

        assertSame(snapshot, projector.snapshot());
    }

    private Maze createMaze(Position entrance, Position... exits) {
        return new Maze(
                Maze.MIN_DIMENSION,
                Maze.MIN_DIMENSION,
                new Cell[Maze.MIN_DIMENSION][Maze.MIN_DIMENSION],
                entrance,
                List.of(exits));
    }
}