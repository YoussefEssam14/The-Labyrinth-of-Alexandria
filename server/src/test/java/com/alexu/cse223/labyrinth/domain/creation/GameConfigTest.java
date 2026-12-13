package com.alexu.cse223.labyrinth.domain.creation;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

import org.junit.jupiter.api.Test;

class GameConfigTest {

    @Test
    void defaultsMatchSpecSuggestions() {
        GameConfig config = new GameConfig(1, "EASY", 42L);

        assertEquals(1, config.getMazeId());
        assertEquals("EASY", config.getLevelId());
        assertEquals(42L, config.getSeed());
        assertEquals(0.15, config.getGemProbability());
        assertEquals(3, config.getMaxGems());
        assertEquals(2, config.getEnemyCount());
    }

    @Test
    void fullConstructorStoresValidValuesAndRejectsInvalidBounds() {
        GameConfig config = new GameConfig(1, "MEDIUM", 12345L, 0.5, 5, 4);

        assertEquals(1, config.getMazeId());
        assertEquals("MEDIUM", config.getLevelId());
        assertEquals(12345L, config.getSeed());
        assertEquals(0.5, config.getGemProbability());
        assertEquals(5, config.getMaxGems());
        assertEquals(4, config.getEnemyCount());

        assertThrows(IllegalArgumentException.class, () -> new GameConfig(1, null, 1L));
        assertThrows(IllegalArgumentException.class, () -> new GameConfig(1, "  ", 1L));
        assertThrows(IllegalArgumentException.class, () -> new GameConfig(1, "EASY", 1L, -0.1, 3, 2));
        assertThrows(IllegalArgumentException.class, () -> new GameConfig(1, "EASY", 1L, 1.1, 3, 2));
        assertThrows(IllegalArgumentException.class, () -> new GameConfig(1, "EASY", 1L, Double.NaN, 3, 2));
        assertThrows(IllegalArgumentException.class, () -> new GameConfig(1, "EASY", 1L, 0.15, -1, 2));
        assertThrows(IllegalArgumentException.class, () -> new GameConfig(1, "EASY", 1L, 0.15, 3, 1));
    }
}