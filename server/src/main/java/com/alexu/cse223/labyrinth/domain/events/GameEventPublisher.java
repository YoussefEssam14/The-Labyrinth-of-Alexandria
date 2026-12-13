package com.alexu.cse223.labyrinth.domain.events;

import java.util.ArrayList;
import java.util.List;
import java.util.Objects;

/**
 * Synchronous event dispatcher that maintains subscribed {@link GameObserver} instances and
 * broadcasts resolved {@link GameEvent} notifications to them in registration order.
 */
public class GameEventPublisher {
    private final List<GameObserver> observers = new ArrayList<>();

    /**
     * Registers an observer to receive subsequent events in subscription order.
     * Does not replay past events; registering the same instance twice delivers duplicate notifications.
     *
     * @param observer listener to attach to this publisher
     * @throws NullPointerException if {@code observer} is {@code null}
     */
    public void subscribe(GameObserver observer) {
        observers.add(Objects.requireNonNull(observer, "observer must not be null"));
    }

    /**
     * Broadcasts a resolved event synchronously to all subscribed observers in registration order.
     * Completes as a no-op after null validation if no observers are subscribed.
     *
     * @param event resolved domain event to dispatch
     * @throws NullPointerException if {@code event} is {@code null}
     */
    public void publish(GameEvent event) {
        Objects.requireNonNull(event, "event must not be null");
        for (GameObserver observer : observers) {
            observer.onEvent(event);
        }
    }
}