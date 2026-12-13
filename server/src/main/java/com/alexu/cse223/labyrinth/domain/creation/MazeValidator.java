package com.alexu.cse223.labyrinth.domain.creation;

import java.util.ArrayDeque;
import java.util.HashSet;
import java.util.Objects;
import java.util.Queue;
import java.util.Set;

import com.alexu.cse223.labyrinth.domain.model.Cell;
import com.alexu.cse223.labyrinth.domain.model.CellType;
import com.alexu.cse223.labyrinth.domain.model.Direction;
import com.alexu.cse223.labyrinth.domain.model.Maze;
import com.alexu.cse223.labyrinth.domain.model.Position;

/**
 * Stateless validator that verifies {@link Maze} structural invariants and path reachability
 * from the entrance to every exit.
 */
public class MazeValidator {

    /**
     * Validates that {@code m} satisfies all structural and reachability rules:
     * dimensions in  [{@link Maze#MIN_DIMENSION}, {@link Maze#MAX_DIMENSION}], exactly one {@code ENTRANCE}, at least one
     * {@code EXIT}, mutually paired {@code LOOPHOLE} cells, and every {@code EXIT}
     * reachable from {@code ENTRANCE} through non-wall, non-well cells.
     *
     * @param m maze to validate
     * @throws NullPointerException     if {@code m} is {@code null}
     * @throws IllegalArgumentException if any structural or reachability rule is
     *                                  violated
     */
    public static void validate(Maze m) {
        Objects.requireNonNull(m, "Maze must not be null");
        if (m.getHeight() < Maze.MIN_DIMENSION || m.getHeight() > Maze.MAX_DIMENSION || m.getWidth() < Maze.MIN_DIMENSION || m.getWidth() > Maze.MAX_DIMENSION) {
            throw new IllegalArgumentException("Width and Height must be in [" + Maze.MIN_DIMENSION + "," + Maze.MAX_DIMENSION + "]");
        }
        if (m.getExits() == null || m.getExits().isEmpty()) {
            throw new IllegalArgumentException("At least one EXIT required");
        }

        int entranceCount = 0;
        int exitCount = 0;

        for (var x = 0; x < m.getWidth(); ++x) {
            for (var y = 0; y < m.getHeight(); y++) {
                Position p = new Position(x, y);
                Cell cell = m.cellAt(p);
                if (cell == null) {
                    throw new IllegalArgumentException("Null cell at " + p);
                }
                if (cell.getType() == CellType.ENTRANCE) {
                    entranceCount++;
                } else if (cell.getType() == CellType.EXIT) {
                    exitCount++;
                } else if (cell.getType() == CellType.LOOPHOLE) {
                    Position partner = cell.getPartner();
                    if (partner == null || partner.equals(p) || !m.inBounds(partner)) {
                        throw new IllegalArgumentException("Invalid loophole target at " + p);
                    }
                    Cell partnerCell = m.cellAt(partner);
                    if (partnerCell.getType() != CellType.LOOPHOLE || !p.equals(partnerCell.getPartner())) {
                        throw new IllegalArgumentException(
                                "Loopholes must be mutually paired: " + p + " <-> " + partner);
                    }
                }
            }
        }

        if (entranceCount != 1 || m.getEntrance() == null || !m.inBounds(m.getEntrance())
                || m.cellAt(m.getEntrance()).getType() != CellType.ENTRANCE) {
            throw new IllegalArgumentException("Maze must have exactly one ENTRANCE");
        }
        if (exitCount != m.getExits().size()) {
            throw new IllegalArgumentException("Maze exit list does not match EXIT cells on grid");
        }

        // BFS from ENTRANCE to see if EXIT is reachable
        Set<Position> visited = new HashSet<>();
        Queue<Position> queue = new ArrayDeque<>();
        visited.add(m.getEntrance());
        queue.add(m.getEntrance());

        while (!queue.isEmpty()) {
            Position curr = queue.poll();
            Cell cell = m.cellAt(curr);

            if (cell.getType() == CellType.LOOPHOLE && visited.add(cell.getPartner())) {
                queue.add(cell.getPartner());
            }

            for (Direction d : Direction.values()) {
                Position next = curr.step(d);
                CellType nextType = m.inBounds(next) ? m.cellAt(next).getType() : null;
                if (nextType != null && nextType != CellType.WALL && nextType != CellType.WELL
                        && visited.add(next)) {
                    queue.add(next);
                }
            }
        }

        for (Position exit : m.getExits()) {
            if (!visited.contains(exit)) {
                throw new IllegalArgumentException("Unreachable EXIT at " + exit);
            }
        }
    }
}
