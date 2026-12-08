/*
The facade use it to publish the events coming from the server to the observers
*/

import { Injectable } from "@angular/core";
import { Subject } from "rxjs";
import { EventDto } from "../api/dtos";

@Injectable(
    {
        providedIn:`root`
    }
)
export class GameEventBusService{
    private readonly eventSubject = new Subject<EventDto>;
    readonly event$ = this.eventSubject.asObservable();
    publishMany(events:EventDto[]): void{
        for(const event of events){
            this.eventSubject.next(event);
        }
    }
}