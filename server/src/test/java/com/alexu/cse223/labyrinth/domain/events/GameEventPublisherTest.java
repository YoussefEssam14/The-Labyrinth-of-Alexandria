package com.alexu.cse223.labyrinth.domain.events;

import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.verify;

import java.util.ArrayList;
import java.util.List;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import com.alexu.cse223.labyrinth.domain.model.GameStatus;
import com.alexu.cse223.labyrinth.domain.model.Position;

@ExtendWith(MockitoExtension.class)
class GameEventPublisherTest {

    private record StubEvent(String gameId, int turn) implements GameEvent {
    }

    @Mock
    private GameObserver mockObserver;

    @Test
    void subscribeRejectsNullObserver() {
        GameEventPublisher publisher = new GameEventPublisher();
        assertThrows(NullPointerException.class, () -> publisher.subscribe(null));
    }

    @Test
    void publishRejectsNullEvent() {
        GameEventPublisher publisher = new GameEventPublisher();
        assertThrows(NullPointerException.class, () -> publisher.publish(null));
    }

    @Test
    void publishWithNoSubscribersCompletesWithoutError() {
        GameEventPublisher publisher = new GameEventPublisher();
        assertDoesNotThrow(() -> publisher.publish(new StubEvent("g1", 0)));
    }

    @Test
    void publishNotifiesSubscribersInRegistrationOrder() {
        GameEventPublisher publisher = new GameEventPublisher();
        List<String> callOrder = new ArrayList<>();

        GameObserver first = event -> callOrder.add("first:" + event.turn());
        GameObserver second = event -> callOrder.add("second:" + event.turn());

        publisher.subscribe(first);
        publisher.subscribe(second);
        publisher.subscribe(first);

        publisher.publish(new StubEvent("g1", 1));
        publisher.publish(new StubEvent("g1", 2));

        assertEquals(
                List.of("first:1", "second:1", "first:1", "first:2", "second:2", "first:2"),
                callOrder);
    }

    @Test
    void publishDeliversEveryConcreteEventTypeToObserver() {
        GameEventPublisher publisher = new GameEventPublisher();
        publisher.subscribe(mockObserver);

        List<GameEvent> events = List.of(
                new HeroMovedEvent("g1", 1, new Position(0, 0), new Position(1, 0)),
                new TeleportedThroughLoopholeEvent("g1", 2, new Position(1, 0), new Position(3, 3)),
                new GemCollectedEvent("g1", 3, new Position(3, 3), 4),
                new LifeLostEvent("g1", 4, LifeLossCause.ENEMY_CONTACT, 3),
                new GameEndedEvent("g1", 5, GameStatus.WON, null));

        for (GameEvent event : events) {
            publisher.publish(event);
            verify(mockObserver).onEvent(event);
        }
    }
}