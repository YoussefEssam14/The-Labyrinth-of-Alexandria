package com.alexu.cse223.labyrinth.api.dto;

import java.util.List;

public class MoveResponseDto {
    private GameStateDto state;
    private List<EventDto> events;

    public MoveResponseDto() {}

    public MoveResponseDto(GameStateDto state, List<EventDto> events) {
        this.state = state;
        this.events = events;
    }

    public GameStateDto getState() {
        return state;
    }
    
    public void setState(GameStateDto state) {
        this.state = state;
    }

    public List<EventDto> getEvents() {
        return events;
    }

    public void setEvents(List<EventDto> events) {
        this.events = events;
    }
}
