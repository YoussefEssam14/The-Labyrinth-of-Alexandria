package com.alexu.cse223.labyrinth.adapter;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

import java.util.ArrayList;
import java.util.List;

import org.junit.jupiter.api.Test;

import com.alexu.cse223.labyrinth.domain.model.CellType;
import com.alexu.cse223.labyrinth.domain.model.Maze;
import com.alexu.cse223.labyrinth.domain.model.Position;

class LegacyTextMazeAdapterTest {

        private static List<String> validRows() {
                return List.of(
                                "S.#.....",
                                "..#..W..",
                                ".1.....a",
                                "........",
                                "........",
                                ".....1..",
                                "..a.....",
                                ".......E");
        }

        @Test
        void loadsAsciiMazeWithAllTileTypesAndPairedLoopholes() {
                List<String> mutable = new ArrayList<>(validRows());
                LegacyTextMazeAdapter adapter = new LegacyTextMazeAdapter(1, "Ancient Catacombs", mutable);
                mutable.clear(); // defensive copy protects adapter

                assertEquals(1, adapter.id());
                assertEquals("Ancient Catacombs", adapter.metadata().getName());
                assertEquals(8, adapter.metadata().getWidth());
                assertEquals(8, adapter.metadata().getHeight());

                Maze maze = adapter.load();
                assertEquals(new Position(0, 0), maze.getEntrance());
                assertEquals(CellType.WALL, maze.cellAt(new Position(2, 0)).getType());
                assertEquals(CellType.WELL, maze.cellAt(new Position(5, 1)).getType());
                assertEquals(CellType.EXIT, maze.cellAt(new Position(7, 7)).getType());

                assertEquals(CellType.LOOPHOLE, maze.cellAt(new Position(1, 2)).getType());
                assertEquals(new Position(5, 5), maze.cellAt(new Position(1, 2)).getPartner());
                assertEquals(new Position(1, 2), maze.cellAt(new Position(5, 5)).getPartner());

                assertEquals(new Position(2, 6), maze.cellAt(new Position(7, 2)).getPartner());
                assertEquals(new Position(7, 2), maze.cellAt(new Position(2, 6)).getPartner());
        }

        @Test
        void constructorRejectsInvalidMetadataOrJaggedRows() {
                List<String> rows = validRows();

                assertThrows(IllegalArgumentException.class, () -> new LegacyTextMazeAdapter(0, "Maze", rows));
                assertThrows(IllegalArgumentException.class, () -> new LegacyTextMazeAdapter(1, "  ", rows));
                assertThrows(NullPointerException.class, () -> new LegacyTextMazeAdapter(1, null, rows));
                assertThrows(NullPointerException.class, () -> new LegacyTextMazeAdapter(1, "Maze", null));
                assertThrows(IllegalArgumentException.class, () -> new LegacyTextMazeAdapter(1, "Maze", List.of()));
                assertThrows(IllegalArgumentException.class,
                                () -> new LegacyTextMazeAdapter(1, "Maze", List.of("S.......", "...")));
        }

        @Test
        void loadRejectsUnknownSymbolUnpairedLoopholeOrUnreachableExit() {
                List<String> unknownSymbol = new ArrayList<>(validRows());
                unknownSymbol.set(3, "...?....");
                assertThrows(IllegalArgumentException.class,
                                () -> new LegacyTextMazeAdapter(1, "Bad", unknownSymbol).load());

                List<String> singleLoophole = new ArrayList<>(validRows());
                singleLoophole.set(5, "........"); // '1' now appears only once
                assertThrows(IllegalArgumentException.class,
                                () -> new LegacyTextMazeAdapter(1, "Single", singleLoophole).load());

                List<String> walledExit = List.of(
                                "S..#....",
                                "...#....",
                                "...#....",
                                "...#....",
                                "...#....",
                                "...#....",
                                "...#....",
                                "...#...E");
                assertThrows(IllegalArgumentException.class,
                                () -> new LegacyTextMazeAdapter(1, "Blocked", walledExit).load());
        }
}
