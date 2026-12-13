/**
 * @brief Unit tests for the GameFacadeService.
 * 
 * Tests cover:
 * - Service initialization and state management
 * - canMove computed property behavior
 * - Game start, load, restart, and delete operations
 * - HUD retrieval
 * - Move handling and event publishing
 * - Error handling scenarios
 * - Loading state management
 */
import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { vi } from 'vitest';

import { GameFacadeService } from './game-facade.service';
import { GameApiService } from '../api/services/game-api.service';
import { GameEventBusService } from '../events/game-event-bus.service';
import {
    GameStateDto,
    HudDto,
    StartGameRequestDto,
} from '../api/dtos';
import { MoveResponseDto } from '../api/dtos/move.response.dto';
import { Direction } from '../../shared/models';

function createGame(status = 'IN_PROGRESS'): GameStateDto {
    return {
        gameId: 'game-123',
        status,
    } as unknown as GameStateDto;
}

function createHud(): HudDto {
    return {} as HudDto;
}

describe('GameFacadeService', () => {
    let service: GameFacadeService;

    let api: {
        startGame: ReturnType<typeof vi.fn>;
        getGame: ReturnType<typeof vi.fn>;
        move: ReturnType<typeof vi.fn>;
        getHud: ReturnType<typeof vi.fn>;
        restart: ReturnType<typeof vi.fn>;
        deleteGame: ReturnType<typeof vi.fn>;
    };

    let eventBus: {
        publishMany: ReturnType<typeof vi.fn>;
    };

    const game = createGame();
    const hud = createHud();

    beforeEach(() => {
        api = {
            startGame: vi.fn().mockReturnValue(of(game)),
            getGame: vi.fn().mockReturnValue(of(game)),
            move: vi.fn().mockReturnValue(
                of({ state: game, events: [] } as MoveResponseDto),
            ),
            getHud: vi.fn().mockReturnValue(of(hud)),
            restart: vi.fn().mockReturnValue(of(game)),
            deleteGame: vi.fn().mockReturnValue(of(undefined)),
        };

        eventBus = {
            publishMany: vi.fn(),
        };

        TestBed.configureTestingModule({
            providers: [
                GameFacadeService,
                { provide: GameApiService, useValue: api },
                { provide: GameEventBusService, useValue: eventBus },
            ],
        });

        service = TestBed.inject(GameFacadeService);
    });

    it('should be created', () => {
        expect(service).toBeTruthy();
    });

    it('should start with empty game and HUD state', () => {
        expect(service.game()).toBeNull();
        expect(service.hud()).toBeNull();
        expect(service.loading()).toBe(false);
        expect(service.error()).toBeNull();
        expect(service.canMove()).toBe(false);
    });

    describe('canMove', () => {
        it('should be true when a game is in progress and not loading', () => {
            service.game.set(game);

            expect(service.canMove()).toBe(true);
        });

        it('should be false when the game is not in progress', () => {
            service.game.set(createGame('WON'));

            expect(service.canMove()).toBe(false);
        });

        it('should be false while a request is loading', () => {
            service.game.set(game);
            service.loading.set(true);

            expect(service.canMove()).toBe(false);
        });
    });

    describe('startGame', () => {
        it('should start a game, save its state, and load its HUD', () => {
            const request = {} as StartGameRequestDto;
            const newGame = createGame();
            const initialHud = createHud();

            api.startGame.mockReturnValue(of(newGame));
            api.getHud.mockReturnValue(of(initialHud));

            service.startGame(request);

            expect(api.startGame).toHaveBeenCalledWith(request);
            expect(service.game()).toEqual(newGame);
            expect(api.getHud).toHaveBeenCalledWith(newGame.gameId);
            expect(service.hud()).toEqual(initialHud);
            expect(service.loading()).toBe(false);
            expect(service.error()).toBeNull();
        });

        it('should set an error when starting a game fails', () => {
            api.startGame.mockReturnValue(
                throwError(() => new Error('Server error')),
            );

            service.startGame({} as StartGameRequestDto);

            expect(service.error()).toBe("Couldn't start a new game");
            expect(service.loading()).toBe(false);
            expect(service.game()).toBeNull();
        });
    });

    describe('loadGame', () => {
        it('should load a game and its HUD', () => {
            const loadedGame = createGame();
            const loadedHud = createHud();

            api.getGame.mockReturnValue(of(loadedGame));
            api.getHud.mockReturnValue(of(loadedHud));

            service.loadGame('game-123');

            expect(api.getGame).toHaveBeenCalledWith('game-123');
            expect(service.game()).toEqual(loadedGame);
            expect(api.getHud).toHaveBeenCalledWith('game-123');
            expect(service.hud()).toEqual(loadedHud);
            expect(service.loading()).toBe(false);
        });

        it('should clear the previous game and HUD before loading', () => {
            service.game.set(createGame());
            service.hud.set(createHud());
            api.getGame.mockReturnValue(
                throwError(() => new Error('Not found')),
            );

            service.loadGame('missing-game');

            expect(service.game()).toBeNull();
            expect(service.hud()).toBeNull();
            expect(service.error()).toBe("Couldn't load this game");
            expect(service.loading()).toBe(false);
        });

        it('should emit the loaded game to subscribers', () => {
            const loadedGame = createGame();
            api.getGame.mockReturnValue(of(loadedGame));

            let emitted: GameStateDto | undefined;
            service.loadGame('game-123').subscribe((value) => {
                emitted = value;
            });

            expect(emitted).toEqual(loadedGame);
            expect(service.loading()).toBe(false);
        });

        it('should propagate load failures to subscribers', () => {
            const failure = new Error('Not found');
            api.getGame.mockReturnValue(throwError(() => failure));

            let received: unknown;
            service.loadGame('missing-game').subscribe({
                error: (error) => {
                    received = error;
                },
            });

            expect(received).toBe(failure);
            expect(service.error()).toBe("Couldn't load this game");
            expect(service.loading()).toBe(false);
        });
    });

    describe('getHud', () => {
        it('should do nothing when there is no current game', () => {
            service.getHud();

            expect(api.getHud).not.toHaveBeenCalled();
        });

        it('should retrieve and store the HUD for the current game', () => {
            const currentHud = createHud();
            service.game.set(game);
            api.getHud.mockReturnValue(of(currentHud));

            service.getHud();

            expect(api.getHud).toHaveBeenCalledWith(game.gameId);
            expect(service.hud()).toEqual(currentHud);
        });

        it('should set an error when the HUD request fails', () => {
            service.game.set(game);
            api.getHud.mockReturnValue(
                throwError(() => new Error('Server error')),
            );

            service.getHud();

            expect(service.error()).toBe("Couldn't load HUD information");
        });
    });

    describe('move', () => {
        it('should send a move, update game state, and publish returned events', () => {
            const currentGame = createGame();
            const updatedGame = createGame();
            const events = [{ type: 'GEM_COLLECTED' }];
            const response = {
                state: updatedGame,
                events,
            } as unknown as MoveResponseDto;
            const direction = 'RIGHT' as Direction;

            service.game.set(currentGame);
            api.move.mockReturnValue(of(response));

            service.move(direction);

            expect(api.move).toHaveBeenCalledWith(
                currentGame.gameId,
                { direction },
            );
            expect(service.game()).toEqual(updatedGame);
            expect(eventBus.publishMany).toHaveBeenCalledWith(events);
            expect(api.getHud).not.toHaveBeenCalled();
            expect(service.loading()).toBe(false);
            expect(service.error()).toBeNull();
        });

        it('should not send a move when there is no current game', () => {
            service.move('RIGHT' as Direction);

            expect(api.move).not.toHaveBeenCalled();
        });

        it('should not send a move when the game is finished', () => {
            service.game.set(createGame('WON'));

            service.move('RIGHT' as Direction);

            expect(api.move).not.toHaveBeenCalled();
        });

        it('should not send another move while a request is loading', () => {
            service.game.set(game);
            service.loading.set(true);

            service.move('RIGHT' as Direction);

            expect(api.move).not.toHaveBeenCalled();
        });

        it('should set an error when the move request fails', () => {
            service.game.set(game);
            api.move.mockReturnValue(
                throwError(() => new Error('Move rejected')),
            );

            service.move('RIGHT' as Direction);

            expect(service.error()).toBe(
                'The move was not accepted . Plz try again',
            );
            expect(service.loading()).toBe(false);
            expect(eventBus.publishMany).not.toHaveBeenCalled();
        });
    });

    describe('restart', () => {
        it('should restart the current game and reload its HUD', () => {
            const restartedGame = createGame();
            const restartedHud = createHud();

            service.game.set(game);
            api.restart.mockReturnValue(of(restartedGame));
            api.getHud.mockReturnValue(of(restartedHud));

            service.restart();

            expect(api.restart).toHaveBeenCalledWith(game.gameId);
            expect(service.game()).toEqual(restartedGame);
            expect(api.getHud).toHaveBeenCalledWith(restartedGame.gameId);
            expect(service.hud()).toEqual(restartedHud);
            expect(service.loading()).toBe(false);
        });

        it('should do nothing when there is no current game', () => {
            service.restart();

            expect(api.restart).not.toHaveBeenCalled();
        });

        it('should set an error when restarting fails', () => {
            service.game.set(game);
            api.restart.mockReturnValue(
                throwError(() => new Error('Restart failed')),
            );

            service.restart();

            expect(service.error()).toBe("Couldn't restart the game");
            expect(service.loading()).toBe(false);
        });
    });

    describe('deleteGame', () => {
        it('should delete the game and clear game and HUD state', () => {
            service.game.set(game);
            service.hud.set(hud);

            service.deleteGame();

            expect(api.deleteGame).toHaveBeenCalledWith(game.gameId);
            expect(service.game()).toBeNull();
            expect(service.hud()).toBeNull();
            expect(service.loading()).toBe(false);
            expect(service.error()).toBeNull();
        });

        it('should do nothing when there is no current game', () => {
            service.deleteGame();

            expect(api.deleteGame).not.toHaveBeenCalled();
        });

        it('should preserve game state and set an error when deletion fails', () => {
            service.game.set(game);
            api.deleteGame.mockReturnValue(
                throwError(() => new Error('Delete failed')),
            );

            service.deleteGame();

            expect(service.game()).toEqual(game);
            expect(service.error()).toBe('Could not delete the game');
            expect(service.loading()).toBe(false);
        });
    });

    describe('cleanupFinishedGame', () => {
        const storageKey = 'labyrinth_maze_id_game-123';

        it('should delete the server session and local mapping but keep the snapshot', () => {
            const finished = createGame('WON');
            service.game.set(finished);
            service.hud.set(hud);
            service.mazeId.set(2);
            localStorage.setItem(storageKey, '2');

            service.cleanupFinishedGame(finished.gameId);

            expect(api.deleteGame).toHaveBeenCalledWith(finished.gameId);
            expect(service.game()).toEqual(finished);
            expect(service.hud()).toEqual(hud);
            expect(service.mazeId()).toBe(2);
            expect(localStorage.getItem(storageKey)).toBeNull();
        });

        it('should delete a session only once', () => {
            const finished = createGame('LOST');
            service.game.set(finished);

            service.cleanupFinishedGame(finished.gameId);
            service.cleanupFinishedGame(finished.gameId);

            expect(api.deleteGame).toHaveBeenCalledTimes(1);
        });

        it('should still clear the local mapping when the server delete fails', () => {
            const finished = createGame('WON');
            service.game.set(finished);
            localStorage.setItem(storageKey, '1');
            api.deleteGame.mockReturnValue(
                throwError(() => new Error('Not found')),
            );

            service.cleanupFinishedGame(finished.gameId);

            expect(service.game()).toEqual(finished);
            expect(localStorage.getItem(storageKey)).toBeNull();
        });
    });

    describe('restartFresh', () => {
        it('should start a new session with the same maze and difficulty', () => {
            const finished = { ...createGame('WON'), levelId: 'HARD' } as GameStateDto;
            const started = createGame('IN_PROGRESS');
            service.game.set(finished);
            service.mazeId.set(3);
            api.startGame.mockReturnValue(of(started));

            service.restartFresh();

            expect(api.startGame).toHaveBeenCalledWith({
                mazeId: 3,
                level: 'HARD',
                seed: null,
            });
            expect(service.game()).toEqual(started);
        });

        it('should fail when there is no game to restart', () => {
            let received: unknown;
            service.restartFresh().subscribe({
                error: (error) => {
                    received = error;
                },
            });

            expect(received).toBeInstanceOf(Error);
            expect(api.startGame).not.toHaveBeenCalled();
        });
    });
});
