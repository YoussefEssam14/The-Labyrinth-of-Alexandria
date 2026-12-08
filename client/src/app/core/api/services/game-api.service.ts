import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { environment } from '../../../../environments/environment.development';
import { GameStateDto, HudDto, MoveRequestDto, StartGameRequestDto } from '../dtos';
import { Observable } from 'rxjs';
import { MoveResponseDto } from '../dtos/move.response.dto';

@Injectable(
    {providedIn : 'root'}
)
export class GameApiService {
    private readonly http = inject(HttpClient);
    private readonly baseUrl = environment.apiBaseUrl;

    startGame(request : StartGameRequestDto):Observable<GameStateDto>{
        return this.http.post<GameStateDto>(`${this.baseUrl}/games`,request);
    }
    getGame(gameId : string): Observable<GameStateDto>{
        return this.http.get<GameStateDto>(`${this.baseUrl}/games/${gameId}`);
    }
    move(gameId:string,direction:MoveRequestDto): Observable<MoveResponseDto>{
        return this.http.post<MoveResponseDto>(`${this.baseUrl}/games/${gameId}/moves`,direction);
    }
    getHud(gameId:string) : Observable<HudDto>{
        return this.http.get<HudDto>(`${this.baseUrl}/games/${gameId}/hud`)
    }
    restart(gameId:string):Observable<GameStateDto>{
        return this.http.post<GameStateDto>(`${this.baseUrl}/games/${gameId}/restart`,null);
    }
    deleteGame(gameId:string): Observable<void>{
        return this.http.delete<void>(`${this.baseUrl}/games/${gameId}`);
    }
}
