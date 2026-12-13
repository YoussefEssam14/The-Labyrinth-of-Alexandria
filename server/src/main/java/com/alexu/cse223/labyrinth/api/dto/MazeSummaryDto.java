package com.alexu.cse223.labyrinth.api.dto;

/**
 * Lightweight maze catalogue entry returned when listing available mazes.
 *
 * @param id     unique numeric maze identifier
 * @param name   human-readable maze display title
 * @param width  number of columns in the maze grid
 * @param height number of rows in the maze grid
 */
public record MazeSummaryDto(int id, String name, int width, int height) {}
