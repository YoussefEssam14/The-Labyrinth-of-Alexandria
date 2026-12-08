package com.alexu.cse223.labyrinth.domain.creation;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

import java.util.HashSet;
import java.util.List;
import java.util.Set;

import org.junit.jupiter.api.Test;

import com.alexu.cse223.labyrinth.domain.engine.SeededRandomSource;
import com.alexu.cse223.labyrinth.domain.model.CellType;
import com.alexu.cse223.labyrinth.domain.model.Enemy;
import com.alexu.cse223.labyrinth.domain.model.Gem;
import com.alexu.cse223.labyrinth.domain.model.Maze;
import com.alexu.cse223.labyrinth.domain.model.Position;

class CellContentFactoryTest {

    private Maze simpleMaze() {
        return new MazeBuilder()
                .size(8, 8)
                .tile(new Position(0, 0), CellType.ENTRANCE)
                .tile(new Position(7, 7), CellType.EXIT)
                .build();
    }

    @Test
    void createEnemiesSpawnsDistinctFloorPositionsExcludingEntranceWithSequentialIds() {
        Maze maze = simpleMaze();
        CellContentFactory factory = new CellContentFactory();

        List<Enemy> enemies = factory.createEnemies(maze, 4, new SeededRandomSource(42L));

        assertEquals(4, enemies.size());
        Set<Position> positions = new HashSet<>();
        for (int i = 0; i < enemies.size(); i++) {
            Enemy enemy = enemies.get(i);
            assertEquals(i + 1, enemy.getId());
            assertNotEquals(maze.getEntrance(), enemy.getPosition());
            assertEquals(CellType.FLOOR, maze.cellAt(enemy.getPosition()).getType());
            positions.add(enemy.getPosition());
        }
        assertEquals(4, positions.size());
    }

    @Test
    void createEnemiesIsDeterministicForSameSeed() {
        Maze maze = simpleMaze();
        List<Enemy> first = new CellContentFactory().createEnemies(maze, 3, new SeededRandomSource(99L));
        List<Enemy> second = new CellContentFactory().createEnemies(maze, 3, new SeededRandomSource(99L));

        for (int i = 0; i < 3; i++) {
            assertEquals(first.get(i).getId(), second.get(i).getId());
            assertEquals(first.get(i).getPosition(), second.get(i).getPosition());
        }
    }

    @Test
    void createEnemiesRejectsNegativeOrTooLargeCount() {
        Maze maze = simpleMaze();
        CellContentFactory factory = new CellContentFactory();

        assertThrows(IllegalArgumentException.class,
                () -> factory.createEnemies(maze, -1, new SeededRandomSource(1L)));
        assertThrows(IllegalArgumentException.class,
                () -> factory.createEnemies(maze, 100, new SeededRandomSource(1L)));
    }

    @Test
    void createGemAssignsSequentialIds() {
        CellContentFactory factory = new CellContentFactory();
        Position p1 = new Position(1, 2);
        Position p2 = new Position(3, 4);

        Gem g1 = factory.createGem(p1);
        Gem g2 = factory.createGem(p2);

        assertEquals(1, g1.getId());
        assertEquals(p1, g1.getPosition());
        assertEquals(2, g2.getId());
        assertEquals(p2, g2.getPosition());
    }
}
