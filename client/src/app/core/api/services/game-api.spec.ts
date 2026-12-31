/**
 * @brief Unit tests for the GameApiService.
 * 
 * Tests cover:
 * - Service instantiation
 * - POST startGame endpoint
 * - GET game state endpoint
 * - POST move endpoint
 * - GET HUD endpoint
 * - POST restart endpoint
 * - DELETE game endpoint
 * - Backend error propagation
 */
import { TestBed } from '@angular/core/testing';

import { provideHttpClient } from '@angular/common/http';

import {
    provideHttpClientTesting,
    HttpTestingController
} from '@angular/common/http/testing';

import { environment } from '../../../../environments/environment.development';

import { GameApiService } from './game-api.service';

import {
    GameStateDto,
    HudDto,
    MoveRequestDto,
    StartGameRequestDto
} from '../dtos';

import { MoveResponseDto } from '../dtos/move.response.dto';


describe('GameApi', () => {

    let service: GameApiService;
    let httpMock: HttpTestingController;

    const baseUrl = environment.apiBaseUrl;


    beforeEach(() => {

        TestBed.configureTestingModule({

            providers: [
                provideHttpClient(),
                provideHttpClientTesting()
            ]

        });

        service = TestBed.inject(GameApiService);

        httpMock = TestBed.inject(HttpTestingController);

    });


    afterEach(() => {

        httpMock.verify();

    });


    it('should be created', () => {

        expect(service).toBeTruthy();

    });


    // 1. Test startGame()

    it('should POST a request to start a new game', () => {

        const gameRequest = {} as unknown as StartGameRequestDto;

        const mockGame = {} as GameStateDto;

        let actualGame: GameStateDto | undefined;


        service.startGame(gameRequest).subscribe(game => {

            actualGame = game;

        });


        const request = httpMock.expectOne(
            `${baseUrl}/games`
        );


        expect(request.request.method).toBe('POST');

        expect(request.request.body).toEqual(gameRequest);


        request.flush(mockGame, { status: 201, statusText: 'Created' });


        expect(actualGame).toEqual(mockGame);

    });


    // 2. Test getGame()

    it('should GET a game by its ID', () => {

        const gameId = 'game-123';

        const mockGame = {} as GameStateDto;

        let actualGame: GameStateDto | undefined;


        service.getGame(gameId).subscribe(game => {

            actualGame = game;

        });


        const request = httpMock.expectOne(
            `${baseUrl}/games/${gameId}`
        );


        expect(request.request.method).toBe('GET');


        request.flush(mockGame);


        expect(actualGame).toEqual(mockGame);

    });


    // 3. Test move()

    it('should POST a move request', () => {

        const gameId = 'game-123';

        const moveRequest = {} as unknown as MoveRequestDto;

        const mockResponse = {} as MoveResponseDto;

        let actualResponse: MoveResponseDto | undefined;


        service.move(gameId, moveRequest).subscribe(response => {

            actualResponse = response;

        });


        const request = httpMock.expectOne(
            `${baseUrl}/games/${gameId}/moves`
        );


        expect(request.request.method).toBe('POST');

        expect(request.request.body).toEqual(moveRequest);


        request.flush(mockResponse);


        expect(actualResponse).toEqual(mockResponse);

    });


    // 4. Test getHud()

    it('should GET the HUD information', () => {

        const gameId = 'game-123';

        const mockHud = {} as HudDto;

        let actualHud: HudDto | undefined;


        service.getHud(gameId).subscribe(hud => {

            actualHud = hud;

        });


        const request = httpMock.expectOne(
            `${baseUrl}/games/${gameId}/hud`
        );


        expect(request.request.method).toBe('GET');


        request.flush(mockHud);


        expect(actualHud).toEqual(mockHud);

    });


    // 5. Test restart()

    it('should POST a request to restart the game', () => {

        const gameId = 'game-123';

        const mockGame = {} as GameStateDto;

        let actualGame: GameStateDto | undefined;


        service.restart(gameId).subscribe(game => {

            actualGame = game;

        });


        const request = httpMock.expectOne(
            `${baseUrl}/games/${gameId}/restart`
        );


        expect(request.request.method).toBe('POST');

        expect(request.request.body).toBeNull();


        request.flush(mockGame);


        expect(actualGame).toEqual(mockGame);

    });


    // 6. Test deleteGame()

    it('should DELETE a game by its ID', () => {

    const gameId = 'game-123';
    let completed = false;

    service.deleteGame(gameId).subscribe({
        complete: () => {
            completed = true;
        }
    });

    const request = httpMock.expectOne(
        `${baseUrl}/games/${gameId}`
    );

    expect(request.request.method).toBe('DELETE');

    request.flush(null, { status: 204, statusText: 'No Content' });

    expect(completed).toBe(true);
});


    // 7. Test backend errors

    it('should propagate backend errors', () => {

    const gameId = 'invalid-game';

    let receivedStatus: number | undefined;

    service.getGame(gameId).subscribe({

        error: (error) => {
            receivedStatus = error.status;
        }

    });

    const request = httpMock.expectOne(
        `${baseUrl}/games/${gameId}`
    );

    request.flush(
        { message: 'Game not found' },
        {
            status: 404,
            statusText: 'Not Found'
        }
    );

    expect(receivedStatus).toBe(404);

});

});