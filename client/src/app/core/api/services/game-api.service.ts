import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { environment } from '../../../../environments/environment.development';
import { GameStateDto, HudDto, MoveRequestDto, StartGameRequestDto } from '../dtos';
import { Observable } from 'rxjs';
import { MoveResponseDto } from '../dtos/move.response.dto';

/**
 * @brief API service for game-related operations.
 * 
 * Provides methods to interact with the game API endpoints including
 * starting games, retrieving game state, making moves, and managing game sessions.
 */
@Injectable(
    {providedIn : 'root'}
)
export class GameApiService {
    private readonly http = inject(HttpClient);
    private readonly baseUrl = environment.apiBaseUrl;

    /**
     * @brief Starts a new game session.
     * @param request The start game request containing player info, maze ID, and level.
     * @returns Observable emitting the initial game state.
     */
    startGame(request : StartGameRequestDto):Observable<GameStateDto>{
        return this.http.post<GameStateDto>(`${this.baseUrl}/games`,request);
    }

    /**
     * @brief Retrieves the current game state.
     * @param gameId The unique identifier of the game.
     * @returns Observable emitting the game state.
     */
    getGame(gameId : string): Observable<GameStateDto>{
        return this.http.get<GameStateDto>(`${this.baseUrl}/games/${gameId}`);
    }

    /**
     * @brief Submits a move in the game.
     * @param gameId The unique identifier of the game.
     * @param direction The direction of the move (UP, DOWN, LEFT, RIGHT).
     * @returns Observable emitting the move response with updated game state.
     */
    move(gameId:string,direction:MoveRequestDto): Observable<MoveResponseDto>{
        return this.http.post<MoveResponseDto>(`${this.baseUrl}/games/${gameId}/moves`,direction);
    }

    /**
     * @brief Retrieves HUD (Heads-Up Display) information.
     * @param gameId The unique identifier of the game.
     * @returns Observable emitting HUD data including lives, position, turn, etc.
     */
    getHud(gameId:string) : Observable<HudDto>{
        return this.http.get<HudDto>(`${this.baseUrl}/games/${gameId}/hud`)
    }

    /**
     * @brief Restarts the current game session.
     * @param gameId The unique identifier of the game.
     * @returns Observable emitting the restarted game state.
     */
    restart(gameId:string):Observable<GameStateDto>{
        return this.http.post<GameStateDto>(`${this.baseUrl}/games/${gameId}/restart`,null);
    }

    /**
     * @brief Deletes a game session.
     * @param gameId The unique identifier of the game.
     * @returns Observable emitting void when the game is successfully deleted.
     */
    deleteGame(gameId:string): Observable<void>{
        return this.http.delete<void>(`${this.baseUrl}/games/${gameId}`);
    }
}
