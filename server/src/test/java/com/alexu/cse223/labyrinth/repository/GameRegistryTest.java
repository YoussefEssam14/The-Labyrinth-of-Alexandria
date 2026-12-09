package com.alexu.cse223.labyrinth.repository;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertSame;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.util.List;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import com.alexu.cse223.labyrinth.adapter.MazeSource;
import com.alexu.cse223.labyrinth.domain.creation.GameConfig;
import com.alexu.cse223.labyrinth.domain.creation.GameSessionBuilder;
import com.alexu.cse223.labyrinth.domain.creation.MazeBuilder;
import com.alexu.cse223.labyrinth.domain.engine.GameSession;
import com.alexu.cse223.labyrinth.domain.model.CellType;
import com.alexu.cse223.labyrinth.domain.model.Maze;
import com.alexu.cse223.labyrinth.domain.model.MazeSummary;
import com.alexu.cse223.labyrinth.domain.model.Position;

class GameRegistryTest {

    private GameRegistry registry;

    @BeforeEach
    void setUp() {
        registry = GameRegistry.getInstance();
        registry.clear();
    }

    private GameSession createSession() {
        Maze maze = new MazeBuilder()
                .size(8, 8)
                .tile(new Position(0, 0), CellType.ENTRANCE)
                .tile(new Position(7, 7), CellType.EXIT)
                .build();
        GameConfig config = new GameConfig();
        config.setPlayerName("Player1");
        config.setMazeId(1);
        config.setLevelId("EASY");
        config.setSeed(1L);
        return new GameSessionBuilder()
                .config(config)
                .maze(maze)
                .strategy((enemy, state, random) -> enemy.getPosition())
                .build();
    }

    @Test
    void getInstanceAlwaysReturnsSameSingleton() {
        assertSame(GameRegistry.getInstance(), GameRegistry.getInstance());
    }

    @Test
    void savesFindsAndDeletesSessions() {
        GameSession session = createSession();

        registry.save(session);
        assertTrue(registry.findById(session.getId()).isPresent());
        assertSame(session, registry.findById(session.getId()).get());

        registry.delete(session.getId());
        assertTrue(registry.findById(session.getId()).isEmpty());
        // Deleting missing session is a no-op
        registry.delete(session.getId());
    }

    @Test
    void rejectsNullOrBlankSessionArguments() {
        assertThrows(NullPointerException.class, () -> registry.save(null));
        assertThrows(IllegalArgumentException.class, () -> registry.findById(null));
        assertThrows(IllegalArgumentException.class, () -> registry.findById("  "));
        assertThrows(IllegalArgumentException.class, () -> registry.delete(null));
        assertThrows(IllegalArgumentException.class, () -> registry.delete(""));
    }

    @Test
    void registersLooksUpAndListsMazes() {
        Maze maze = new MazeBuilder()
                .size(8, 8)
                .tile(new Position(0, 0), CellType.ENTRANCE)
                .tile(new Position(7, 7), CellType.EXIT)
                .build();
        MazeSource src1 = new MazeSource() {
            @Override
            public int id() {
                return 1;
            }

            @Override
            public Maze load() {
                return maze;
            }

            @Override
            public MazeSummary metadata() {
                return null;
            }

        };

        registry.registerMaze(src1);

        assertTrue(registry.maze(1).isPresent());
        assertSame(src1, registry.maze(1).get());
        assertTrue(registry.maze(999).isEmpty());

        List<Integer> ids = registry.mazeIds();
        assertEquals(List.of(1), ids);
        assertThrows(UnsupportedOperationException.class, () -> ids.add(2));
    }

    @Test
    void rejectsInvalidMazeRegistrations() {
        MazeSource nonPositiveId = new MazeSource() {
            @Override
            public int id() {
                return 0;
            }

            @Override
            public Maze load() {
                return null;
            }

            @Override
            public MazeSummary metadata() {
                return null;
            }
        };

        assertThrows(NullPointerException.class, () -> registry.registerMaze(null));
        assertThrows(IllegalArgumentException.class, () -> registry.registerMaze(nonPositiveId));
        assertTrue(registry.maze(-1).isEmpty());
    }
}
