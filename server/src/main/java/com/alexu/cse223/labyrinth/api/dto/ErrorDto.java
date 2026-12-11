package com.alexu.cse223.labyrinth.api.dto;

/**
 * Structured REST error payload returned by {@link com.alexu.cse223.labyrinth.api.GlobalExceptionHandler}.
 *
 * @param status  numeric HTTP status code
 * @param error   short HTTP status reason phrase
 * @param message human-readable explanation of the error
 */
public record ErrorDto(int status, String error, String message) {}
