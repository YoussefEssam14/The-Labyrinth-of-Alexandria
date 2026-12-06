package com.alexu.cse223.labyrinth.domain.model;

public class Cell {
    private CellType type;
    private Position partner;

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
     * Updates the tile category of this cell.
     *
     * @param type the new {@link CellType}
     */
    public void setType(CellType type) {
        this.type = type;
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
