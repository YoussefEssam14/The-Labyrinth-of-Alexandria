import { Injectable } from "@angular/core";
import { Subject } from "rxjs";
import { EventDto } from "../api/dtos";
/**
 * @brief Central event bus for game-related events.
 * 
 * Acts as a publisher-subscriber hub for game events received from the server.
 * The game facade publishes events to this service which can then be observed
 * by any component interested in game events.
 * 
 * @example
 * ```typescript
 * // Subscribe to events
 * this.eventBus.event$.subscribe(event => {
 *   console.log('Event received:', event.type);
 * });
 * 
 * // Publish events (done by GameFacade)
 * this.eventBus.publishMany(events);
 * ```
 */
@Injectable({
    providedIn: `root`
})
export class GameEventBusService {
    private readonly eventSubject = new Subject<EventDto>;
    readonly event$ = this.eventSubject.asObservable();

    /**
     * @brief Publishes multiple events to all subscribers.
     * @param events Array of event data transfer objects to publish.
     */
    publishMany(events:EventDto[]): void{
        for(const event of events){
            this.eventSubject.next(event);
        }
    }
}
