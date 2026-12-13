import { computed, inject, Injectable, signal } from "@angular/core";
import { Observable, ReplaySubject, finalize, throwError } from "rxjs";
import { GameApiService } from "../api/services/game-api.service";
import { GameEventBusService } from "../events/game-event-bus.service";
import { GameStateDto, HudDto, MoveRequestDto, StartGameRequestDto } from "../api/dtos";
import { Direction } from "../../shared/models";
import { MoveResponseDto } from "../api/dtos/move.response.dto";
const MAZE_ID_STORAGE_PREFIX = 'labyrinth_maze_id_';

/**
 * @brief Facade service for game state management.
 * 
 * Provides a high-level interface for game operations while managing
 * loading states, errors, and caching game state in memory.
 * Acts as a bridge between API services and UI components.
 * 
 * @remarks
 * - Uses signals for reactive state management
 * - Handles loading states with automatic error handling
 * - Publishes server events to the event bus
 * - Provides computed properties for UI decisions (e.g., canMove)
 */
@Injectable({
    providedIn: `root`
})
export class GameFacadeService {
    private readonly api = inject(GameApiService);
    private readonly eventBus = inject(GameEventBusService);

    /** Catalogue id of the maze used by the current game (not part of GameStateDto). */
    readonly mazeId = signal<number | null>(null);

    readonly game = signal<GameStateDto | null>(null);
    readonly loading = signal<boolean>(false);
    readonly error = signal<string|null>(null);
    readonly hud = signal<HudDto | null>(null);
    /** Finished sessions already purged, so repeated status effects cannot delete twice. */
    private readonly purgedGameIds = new Set<string>();
    readonly canMove = computed(()=>{
        const currentGame = this.game();
        return currentGame != null && !this.loading() && currentGame.status === `IN_PROGRESS`;
    });

    /**
     * @brief Starts a new game session.
     * @param request The request containing player name, maze ID, and level.
     * 
     * Sets loading state, clears previous game data, and fetches initial game state.
     * Automatically fetches HUD after successful game start.
     */
    startGame(request:StartGameRequestDto): Observable<GameStateDto>{
        this.error.set(null);
        this.loading.set(true);
        this.game.set(null);
        this.hud.set(null);
        this.mazeId.set(null);

        const started = new ReplaySubject<GameStateDto>(1);

        this.api.startGame(request)
            .pipe(finalize(()=>this.loading.set(false)))
            .subscribe({
                next: game => {
                    this.game.set(game);
                    this.getHud();
                    this.mazeId.set(request.mazeId);
                    this.saveMazeId(game.gameId, request.mazeId);
                    started.next(game);
                    started.complete();
                },
                error: (error) =>{
                    this.error.set(`Couldn't start a new game`);
                    started.error(error);
                }
            });

        return started.asObservable();
    }

    /**
     * @brief Retrieves HUD information for the current game.
     * 
     * Fetches HUD data from the API and updates the HUD signal.
     * No-op if no current game is active.
     */
    getHud():void{
        const currentGame = this.game();

        if(!currentGame)return;
        this.api.getHud(currentGame.gameId)
            .subscribe({
                next: (hud) => {
                    this.hud.set(hud)
                },
                error : () => {
                    this.error.set(`Couldn't load HUD information`)
                }
            })
    }


    /**
     * @brief Loads an existing game by ID.
     * @param gameId The unique identifier of the game to load.
     * @returns Observable emitting the loaded game state.
     *
     * Fetches the game state and HUD from the server without creating a new session.
     * The game is cached in the `game` signal whether or not the caller subscribes.
     */
    loadGame(gameId : string): Observable<GameStateDto>{
        this.error.set(null);
        this.loading.set(true);
        this.game.set(null);
        this.hud.set(null);
        this.mazeId.set(null);

        const loaded = new ReplaySubject<GameStateDto>(1);

        this.api.getGame(gameId)
        .pipe(finalize(()=>this.loading.set(false)))
        .subscribe({
            next : game => {
                this.game.set(game);
                this.getHud();
                // Sessions created before ids were tracked (or opened on another
                // device) have no stored theme; default to the first expedition.
                const storedMazeId = this.readMazeId(game.gameId);
                const mazeId = storedMazeId ?? 1;
                this.mazeId.set(mazeId);
                if (storedMazeId === null) {
                    this.saveMazeId(game.gameId, mazeId);
                }
                loaded.next(game);
                loaded.complete();
            },
            error: (error) => {
                this.error.set(`Couldn't load this game`);
                loaded.error(error);
            }
        });

        return loaded.asObservable();
    }

    /**
     * @brief Submits a move in the current game.
     * @param direction The direction of movement (UP, DOWN, LEFT, RIGHT).
     * 
     * Only executes if a game is active and in progress, and not currently loading.
     * Publishes any events returned from the server to the event bus.
     */
    move(direction: Direction):void{
        const currentGame = this.game();
        if(currentGame == null || !this.canMove())return;
        this.error.set(null);
        this.loading.set(true);
        this.api.move(currentGame.gameId, { direction })
        .pipe(finalize(()=>this.loading.set(false)))
        .subscribe({
            next: (response : MoveResponseDto)=>{
                this.game.set(response.state);
                this.eventBus.publishMany(response.events);
            },
            error: ()=> this.error.set(`The move was not accepted . Plz try again`)
        })
    }

    /**
     * @brief Restarts the current game session.
     * 
     * Creates a new game session with the same maze and level.
     * Updates the game state and fetches new HUD data upon success.
     */
    restart():void{
        const currentGame = this.game();
        if(!currentGame)return;
        this.error.set(null);
        this.loading.set(true);

        this.api.restart(currentGame.gameId)
            .pipe(finalize(()=>this.loading.set(false)))
            .subscribe({
                next: (game) => {
                    const mazeId = this.mazeId();
                    this.game.set(game);
                    this.removeMazeId(currentGame.gameId);
                    if (mazeId !== null) this.saveMazeId(game.gameId, mazeId);
                    this.getHud();
                },
                error: () => {
                    this.error.set(`Couldn't restart the game`)
                }
            })
    }

    /**
     * @brief Deletes the current game session.
     * 
     * Removes the game from the server and clears local state.
     * Resets game and HUD signals to null upon successful deletion.
     */
    deleteGame(): void {
        const currentGame = this.game();

        if (!currentGame) return;

        this.error.set(null);
        this.loading.set(true);

        this.api.deleteGame(currentGame.gameId)
            .pipe(finalize(() => this.loading.set(false)))
            .subscribe({
                next: () => {
                    this.game.set(null);
                    this.hud.set(null);
                    this.removeMazeId(currentGame.gameId);
                    this.mazeId.set(null);
                },
                error: () => {
                    this.error.set('Could not delete the game');
                }
            });
    }

    /**
     * @brief Deletes a finished session from the server and removes its local mapping.
     *
     * The in-memory snapshot is intentionally kept so the end screen can still
     * show the final status, score and statistics after the server session and
     * the localStorage entry are gone.
     *
     * @param gameId identifier of the finished session
     */
    cleanupFinishedGame(gameId: string): void {
        if (!gameId || this.purgedGameIds.has(gameId)) return;
        this.purgedGameIds.add(gameId);

        this.api.deleteGame(gameId)
            .pipe(finalize(() => this.removeMazeId(gameId)))
            .subscribe({
                error: () => {
                    // Already removed (404) or temporarily unreachable; the local
                    // mapping is still cleared by finalize.
                }
            });
    }

    /**
     * @brief Starts a fresh session with the same maze and difficulty.
     *
     * The end screen uses this after the finished session has been deleted from
     * the server, so the old restart endpoint would return 404.
     *
     * @returns Observable emitting the initial state of the new session
     */
    restartFresh(): Observable<GameStateDto> {
        const currentGame = this.game();
        const mazeId = this.mazeId();
        if (!currentGame || mazeId === null) {
            return throwError(() => new Error('No game to restart'));
        }
        return this.startGame({
            mazeId,
            level: currentGame.levelId,
            seed: null,
        });
    }

    private saveMazeId(gameId: string, mazeId: number): void {
        if (!Number.isInteger(mazeId)) return;
        try { localStorage.setItem(MAZE_ID_STORAGE_PREFIX + gameId, String(mazeId)); } catch {}
    }

    private readMazeId(gameId: string): number | null {
        try {
            const raw = localStorage.getItem(MAZE_ID_STORAGE_PREFIX + gameId);
            const id = raw == null ? NaN : Number(raw);
            return Number.isInteger(id) ? id : null;
        } catch {
            return null;
        }
    }

    private removeMazeId(gameId: string): void {
        try { localStorage.removeItem(MAZE_ID_STORAGE_PREFIX + gameId); } catch {}
    }
}