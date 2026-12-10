package com.alexu.cse223.labyrinth.adapter;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

import org.junit.jupiter.api.Test;

import com.alexu.cse223.labyrinth.domain.model.CellType;
import com.alexu.cse223.labyrinth.domain.model.Maze;
import com.alexu.cse223.labyrinth.domain.model.Position;

class JsonMazeAdapterTest {

    private static final String VALID_SELF_DESCRIBING_JSON = """
            {
              "id": 2,
              "name": "Catacombs",
              "width": 8,
              "height": 8,
              "cells": [
                ["ENTRANCE", "FLOOR", "WALL", "FLOOR", "FLOOR", "FLOOR", "FLOOR", "FLOOR"],
                ["FLOOR",    "FLOOR", "WALL", "FLOOR", "WELL",  "FLOOR", "FLOOR", "FLOOR"],
                ["FLOOR",    "LOOPHOLE", "FLOOR", "FLOOR", "FLOOR", "FLOOR", "FLOOR", "FLOOR"],
                ["FLOOR",    "FLOOR", "FLOOR", "FLOOR", "FLOOR", "FLOOR", "FLOOR", "FLOOR"],
                ["FLOOR",    "FLOOR", "FLOOR", "FLOOR", "FLOOR", "FLOOR", "FLOOR", "FLOOR"],
                ["FLOOR",    "FLOOR", "FLOOR", "FLOOR", "FLOOR", "LOOPHOLE", "FLOOR", "FLOOR"],
                ["FLOOR",    "FLOOR", "FLOOR", "FLOOR", "FLOOR", "FLOOR", "FLOOR", "FLOOR"],
                ["FLOOR",    "FLOOR", "FLOOR", "FLOOR", "FLOOR", "FLOOR", "FLOOR", "EXIT"]
              ],
              "loopholePairs": [
                [{"x": 1, "y": 2}, {"x": 5, "y": 5}]
              ]
            }
            """;

    @Test
    void loadsSelfDescribingJsonMazeWithMetadataAndLoopholes() {
        JsonMazeAdapter adapter = new JsonMazeAdapter(VALID_SELF_DESCRIBING_JSON);

        assertEquals(2, adapter.id());
        assertEquals("Catacombs", adapter.metadata().getName());
        assertEquals(8, adapter.metadata().getWidth());
        assertEquals(8, adapter.metadata().getHeight());

        Maze maze = adapter.load();
        assertEquals(8, maze.getWidth());
        assertEquals(8, maze.getHeight());
        assertEquals(new Position(0, 0), maze.getEntrance());
        assertEquals(CellType.WALL, maze.cellAt(new Position(2, 0)).getType());
        assertEquals(CellType.WELL, maze.cellAt(new Position(4, 1)).getType());
        assertEquals(CellType.LOOPHOLE, maze.cellAt(new Position(1, 2)).getType());
        assertEquals(new Position(5, 5), maze.cellAt(new Position(1, 2)).getPartner());
        assertEquals(new Position(1, 2), maze.cellAt(new Position(5, 5)).getPartner());
    }

    @Test
    void explicitIdAndNameOverrideSelfDescribingMetadata() {
        JsonMazeAdapter adapter = new JsonMazeAdapter(7, "Custom Title", VALID_SELF_DESCRIBING_JSON);

        assertEquals(7, adapter.id());
        assertEquals("Custom Title", adapter.metadata().getName());
        assertEquals(CellType.EXIT, adapter.load().cellAt(new Position(7, 7)).getType());
    }

    @Test
    void constructorRejectsInvalidArgumentsOrMalformedJson() {
        assertThrows(NullPointerException.class, () -> new JsonMazeAdapter((String) null));
        assertThrows(IllegalArgumentException.class, () -> new JsonMazeAdapter("   "));
        assertThrows(IllegalArgumentException.class, () -> new JsonMazeAdapter("{not valid json"));
        assertThrows(IllegalArgumentException.class, () -> new JsonMazeAdapter("[]"));
        assertThrows(IllegalArgumentException.class,
                () -> new JsonMazeAdapter(0, "Maze", VALID_SELF_DESCRIBING_JSON));
        assertThrows(IllegalArgumentException.class,
                () -> new JsonMazeAdapter(1, "  ", VALID_SELF_DESCRIBING_JSON));
        assertThrows(IllegalArgumentException.class,
                () -> new JsonMazeAdapter("{\"id\":1,\"name\":\"M\",\"width\":0,\"height\":8}"));
    }

    @Test
    void loadRejectsBadCellsUnknownTypeOrInvalidLoopholes() {
        String wrongRows = """
                {
                  "id": 1,
                  "name": "Bad",
                  "width": 8,
                  "height": 8,
                  "cells": [["ENTRANCE"]]
                }
                """;
        assertThrows(IllegalArgumentException.class, () -> new JsonMazeAdapter(wrongRows).load());

        String badCellType = VALID_SELF_DESCRIBING_JSON.replace("\"WELL\"", "\"LAVA\"");
        assertThrows(IllegalArgumentException.class, () -> new JsonMazeAdapter(badCellType).load());

        String badPair = VALID_SELF_DESCRIBING_JSON.replace("[{\"x\": 1, \"y\": 2}, {\"x\": 5, \"y\": 5}]", "[{\"x\": 1, \"y\": 2}]");
        assertThrows(IllegalArgumentException.class, () -> new JsonMazeAdapter(badPair).load());
    }
}
