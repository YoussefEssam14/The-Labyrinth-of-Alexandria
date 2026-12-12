package com.alexu.cse223.labyrinth.domain.model;

/**
 * Single grid tile in a {@link Maze}, holding its {@link CellType} and an optional paired
 * destination {@link Position} when configured as a {@link CellType#LOOPHOLE}.
 */
public class Cell {
    private final CellType type;
    private Position partner;
    
    /**
     * Creates a cell of the given {@link CellType} with no paired loophole destination.
     *
     * @param type tile category governing movement and turn effects on this cell
     */
    public Cell(CellType type) {
        this.type = type;
    }

    /**
     * Returns the tile category governing movement and turn effects on this cell.
     *
     * @return the cell's {@link CellType}
     */
    public CellType getType() {
        return type;
    }

    /**
     * Returns the paired destination coordinate if this cell is a {@link CellType#LOOPHOLE}.
     *
     * @return the partner {@link Position}, or {@code null} for non-loophole cells
     */
    public Position getPartner() {
        return partner;
    }

    /**
     * Links this cell to its paired loophole destination coordinate.
     *
     * @param partner destination {@link Position}, or {@code null} to clear
     */
    public void setPartner(Position partner) {
        this.partner = partner;
    }
}
