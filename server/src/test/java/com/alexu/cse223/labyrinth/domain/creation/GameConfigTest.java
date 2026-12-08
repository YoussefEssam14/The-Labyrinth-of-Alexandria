package com.alexu.cse223.labyrinth.domain.creation;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

import org.junit.jupiter.api.Test;

class GameConfigTest {

    @Test
    void defaultsMatchSpecSuggestions() {
        GameConfig config = new GameConfig();

        assertEquals(0.15, config.getGemProbability());
        assertEquals(3, config.getMaxGems());
        assertEquals(2, config.getEnemyCount());
    }

    @Test
    void settersStoreValidValuesAndRejectInvalidBounds() {
        GameConfig config = new GameConfig();
        config.setPlayerName("Eslam");
        config.setMazeId(1);
        config.setLevelId("MEDIUM");
        config.setSeed(12345L);
        config.setGemProbability(0.5);
        config.setMaxGems(5);
        config.setEnemyCount(4);

        assertEquals("Eslam", config.getPlayerName());
        assertEquals(1, config.getMazeId());
        assertEquals("MEDIUM", config.getLevelId());
        assertEquals(12345L, config.getSeed());
        assertEquals(0.5, config.getGemProbability());
        assertEquals(5, config.getMaxGems());
        assertEquals(4, config.getEnemyCount());

        assertThrows(IllegalArgumentException.class, () -> config.setGemProbability(-0.1));
        assertThrows(IllegalArgumentException.class, () -> config.setGemProbability(1.1));
        assertThrows(IllegalArgumentException.class, () -> config.setMaxGems(-1));
        assertThrows(IllegalArgumentException.class, () -> config.setEnemyCount(1));
    }
}
