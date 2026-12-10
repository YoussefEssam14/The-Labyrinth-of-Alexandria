package com.alexu.cse223.labyrinth.api;

import java.util.NoSuchElementException;

import org.springframework.http.HttpStatus;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;

import com.alexu.cse223.labyrinth.api.dto.ErrorDto;

/**
 * Centralized REST exception handler translating domain and request exceptions into structured
 * {@link ErrorDto} HTTP responses.
 */
@RestControllerAdvice
public class GlobalExceptionHandler {

    /**
     * Maps missing resource exceptions to HTTP {@code 404 Not Found}.
     *
     * @param ex exception thrown when a game session or maze cannot be found
     * @return structured {@link ErrorDto} with status {@code 404}
     */
    @ExceptionHandler(NoSuchElementException.class)
    @ResponseStatus(HttpStatus.NOT_FOUND)
    public ErrorDto handleNotFound(NoSuchElementException ex) {
        return buildError(HttpStatus.NOT_FOUND, ex.getMessage());
    }

    /**
     * Maps invalid domain argument or illegal move exceptions to HTTP {@code 400 Bad Request}.
     *
     * @param ex exception thrown on invalid input or blocked move
     * @return structured {@link ErrorDto} with status {@code 400}
     */
    @ExceptionHandler(IllegalArgumentException.class)
    @ResponseStatus(HttpStatus.BAD_REQUEST)
    public ErrorDto handleBadRequest(IllegalArgumentException ex) {
        return buildError(HttpStatus.BAD_REQUEST, ex.getMessage());
    }

    /**
     * Maps malformed JSON payloads and invalid path/query parameter types to HTTP {@code 400 Bad Request}.
     *
     * @param ex exception thrown during HTTP message deserialization or parameter binding
     * @return structured {@link ErrorDto} with status {@code 400}
     */
    @ExceptionHandler({
        HttpMessageNotReadableException.class,
        MethodArgumentTypeMismatchException.class
    })
    @ResponseStatus(HttpStatus.BAD_REQUEST)
    public ErrorDto handleMalformedRequest(Exception ex) {
        return buildError(HttpStatus.BAD_REQUEST, "Malformed request payload or parameter");
    }

    /**
     * Maps state conflict exceptions (such as moving in a finished game) to HTTP {@code 409 Conflict}.
     *
     * @param ex exception thrown when an operation conflicts with the current session state
     * @return structured {@link ErrorDto} with status {@code 409}
     */
    @ExceptionHandler(IllegalStateException.class)
    @ResponseStatus(HttpStatus.CONFLICT)
    public ErrorDto handleConflict(IllegalStateException ex) {
        return buildError(HttpStatus.CONFLICT, ex.getMessage());
    }

    /**
     * Fallback handler mapping unhandled exceptions to HTTP {@code 500 Internal Server Error}.
     *
     * @param ex unexpected exception
     * @return structured {@link ErrorDto} with status {@code 500}
     */
    @ExceptionHandler(Exception.class)
    @ResponseStatus(HttpStatus.INTERNAL_SERVER_ERROR)
    public ErrorDto handleUnexpected(Exception ex) {
        return buildError(HttpStatus.INTERNAL_SERVER_ERROR, "An unexpected error occurred");
    }

    private ErrorDto buildError(HttpStatus status, String message) {
        String resolvedMessage = (message != null && !message.isBlank()) ? message : status.getReasonPhrase();
        return new ErrorDto(status.value(), status.getReasonPhrase(), resolvedMessage);
    }
}