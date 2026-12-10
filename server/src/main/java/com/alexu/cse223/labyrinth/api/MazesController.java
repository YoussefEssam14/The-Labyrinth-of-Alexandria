package com.alexu.cse223.labyrinth.api;

import java.util.ArrayList;
import java.util.List;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.alexu.cse223.labyrinth.api.dto.MazeDto;
import com.alexu.cse223.labyrinth.api.dto.MazeSummaryDto;
import com.alexu.cse223.labyrinth.domain.model.Maze;
import com.alexu.cse223.labyrinth.domain.model.MazeSummary;
import com.alexu.cse223.labyrinth.facade.GameFacade;

@RestController 
@RequestMapping("/api")
public class MazesController {
    private final GameFacade service;

    public MazesController(GameFacade service) {
        this.service = service;
    }

    @GetMapping("/mazes")
    public List<MazeSummaryDto> listMazes() {
        List<MazeSummary> mazes = service.listMazes();
        List<MazeSummaryDto> mazeDtos = new ArrayList<>();
        for (MazeSummary maze : mazes) {
            mazeDtos.add(new MazeSummaryDto(maze.getId(), maze.getName(), maze.getWidth(), maze.getHeight()));
        }
        return mazeDtos;
    }

    @GetMapping({"/maze/{id}", "/mazes/{id}"}) // allow both until we decide on one
    public MazeDto getMaze(@PathVariable int id) {
        Maze maze = service.getMaze(id);
        return new MazeDto(maze.getWidth(), maze.getHeight(), maze.getCells(), maze.getEntrance(), maze.getExits());
    }

    @GetMapping("/levels")
    public List<String> listLevels() {
        return service.listLevels();
    }
}
