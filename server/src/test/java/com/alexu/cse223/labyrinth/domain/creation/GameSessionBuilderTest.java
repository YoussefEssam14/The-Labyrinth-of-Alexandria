package com.alexu.cse223.labyrinth.domain.creation;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import com.alexu.cse223.labyrinth.domain.engine.GameSession;
import com.alexu.cse223.labyrinth.domain.events.HudSnapshot;
import com.alexu.cse223.labyrinth.domain.model.CellType;
import com.alexu.cse223.labyrinth.domain.model.GameStatus;
import com.alexu.cse223.labyrinth.domain.model.Maze;
import com.alexu.cse223.labyrinth.domain.model.Position;
import com.alexu.cse223.labyrinth.domain.strategy.EnemyMovementStrategy;

@ExtendWith(MockitoExtension.class)
class GameSessionBuilderTest {

    @Mock
    private EnemyMovementStrategy strategy;

    private Maze simpleMaze() {
        return new MazeBuilder()
                .size(8, 8)
                .tile(new Position(0, 0), CellType.ENTRANCE)
                .tile(new Position(7, 7), CellType.EXIT)
                .build();
    }

    private GameConfig validConfig() {
        return new GameConfig(1, "EASY", 7L, 0.15, 3, 3);
    }

    @Test
    void buildCreatesFullyWiredSessionWithInitialHudAndEnemies() {
        Maze maze = simpleMaze();
        GameConfig config = validConfig();

        GameSession session = new GameSessionBuilder()
                .config(config)
                .maze(maze)
                .strategy(strategy)
                .build();

        assertNotNull(session.getId());
        assertFalse(session.getId().isBlank());
        assertEquals(config, session.getConfig());
        assertEquals(GameStatus.IN_PROGRESS, session.getState().getStatus());
        assertEquals(maze.getEntrance(), session.getState().getHero().getPosition());
        assertEquals(3, session.getState().getEnemies().size());

        HudSnapshot hud = session.getHudProjector().snapshot();
        assertEquals(3, hud.getLives());
        assertEquals(maze.getEntrance(), hud.getPosition());
        assertEquals("EASY", hud.getLevelId());
        assertEquals(0, hud.getTurn());
    }

    @Test
    void buildSupportsCustomContentFactory() {
        Maze maze = simpleMaze();
        GameConfig config = validConfig();

        GameSession session = new GameSessionBuilder()
                .config(config)
                .maze(maze)
                .strategy(strategy)
                .contentFactory(new SafeZoneCellContentFactory(6))
                .build();

        assertEquals(3, session.getState().getEnemies().size());
        session.getState().getEnemies().forEach(enemy ->
                assertTrue(enemy.getPosition().manhattan(maze.getEntrance()) >= 6));
    }

    @Test
    void builderMethodsRejectNullArguments() {
        GameSessionBuilder builder = new GameSessionBuilder();

        assertThrows(NullPointerException.class, () -> builder.config(null));
        assertThrows(NullPointerException.class, () -> builder.maze(null));
        assertThrows(NullPointerException.class, () -> builder.strategy(null));
        assertThrows(NullPointerException.class, () -> builder.contentFactory(null));
    }

    @Test
    void buildThrowsIllegalStateWhenRequiredPartsAreMissing() {
        Maze maze = simpleMaze();
        GameConfig config = validConfig();

        assertThrows(IllegalStateException.class, () -> new GameSessionBuilder().build());
        assertThrows(IllegalStateException.class,
                () -> new GameSessionBuilder().config(config).maze(maze).build());
        assertThrows(IllegalStateException.class,
                () -> new GameSessionBuilder().config(config).strategy(strategy).build());
        assertThrows(IllegalStateException.class,
                () -> new GameSessionBuilder().maze(maze).strategy(strategy).build());
    }
}
