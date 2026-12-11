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

/**
 * REST controller exposing maze catalogue, maze grid, and difficulty level endpoints under {@code /api}.
 */
@RestController 
@RequestMapping("/api")
public class MazesController {
    private final GameFacade service;

    /**
     * Constructs a {@link MazesController} delegating catalogue and level lookups to {@link GameFacade}.
     *
     * @param service application facade providing maze and difficulty queries
     */
    public MazesController(GameFacade service) {
        this.service = service;
    }

    /**
     * Lists metadata summaries for all registered mazes.
     *
     * @return list of {@link MazeSummaryDto} entries
     */
    @GetMapping("/mazes")
    public List<MazeSummaryDto> listMazes() {
        List<MazeSummary> mazes = service.listMazes();
        List<MazeSummaryDto> mazeDtos = new ArrayList<>();
        for (MazeSummary maze : mazes) {
            mazeDtos.add(new MazeSummaryDto(maze.getId(), maze.getName(), maze.getWidth(), maze.getHeight()));
        }
        return mazeDtos;
    }

    /**
     * Loads and returns the full tile grid, entrance, and exits for the requested maze.
     *
     * @param id unique numeric maze identifier
     * @return full {@link MazeDto} layout
     */
    @GetMapping({"/maze/{id}", "/mazes/{id}"}) // allow both until we decide on one
    public MazeDto getMaze(@PathVariable int id) {
        Maze maze = service.getMaze(id);
        return new MazeDto(maze.getWidth(), maze.getHeight(), maze.getCells(), maze.getEntrance(), maze.getExits());
    }

    /**
     * Lists available enemy AI difficulty level identifiers in progression order.
     *
     * @return list of registered difficulty level identifiers
     */
    @GetMapping("/levels")
    public List<String> listLevels() {
        return service.listLevels();
    }
}
