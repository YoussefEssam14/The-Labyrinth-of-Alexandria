import { GameStateDto } from "./game-state.dto";
import { EventDto } from "./event.dto";

export interface MoveResponseDto{
    state : GameStateDto;
    events : EventDto[];
}