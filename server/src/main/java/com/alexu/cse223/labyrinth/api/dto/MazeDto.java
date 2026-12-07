package com.alexu.cse223.labyrinth.api.dto;

import java.util.List;

import com.alexu.cse223.labyrinth.domain.model.CellType;
import com.alexu.cse223.labyrinth.domain.model.Position;

public class MazeDto {
    private int id;
    private String name;
    private int width;
    private int height;
    private CellType[][] cells;
    private Position entrance;
    private List<Position> exits;

    public MazeDto() {}

    public MazeDto(int id, String name, int width, int height, CellType[][] cells, Position entrance,
            List<Position> exits) {
        this.id = id;
        this.name = name;
        this.width = width;
        this.height = height;
        this.cells = cells;
        this.entrance = entrance;
        this.exits = exits;
    }

    public int getId() {
        return id;
    }

    public void setId(int id) {
        this.id = id;
    }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }

    public int getWidth() {
        return width;
    }

    public void setWidth(int width) {
        this.width = width;
    }

    public int getHeight() {
        return height;
    }

    public void setHeight(int height) {
        this.height = height;
    }

    public CellType[][] getCells() {
        return cells;
    }

    public void setCells(CellType[][] cells) {
        this.cells = cells;
    }

    public Position getEntrance() {
        return entrance;
    }

    public void setEntrance(Position entrance) {
        this.entrance = entrance;
    }

    public List<Position> getExits() {
        return exits;
    }

    public void setExits(List<Position> exits) {
        this.exits = exits;
    }    
}
