import { computed, inject, Injectable, signal } from "@angular/core";
import { GameApiService } from "../api/services/game-api.service";
import { GameEventBusService } from "../events/game-event-bus.service";
import { GameStateDto, MoveRequestDto, StartGameRequestDto } from "../api/dtos";
import { finalize } from "rxjs";
import { Direction } from "../../shared/models";
import { MoveResponseDto } from "../api/dtos/move.response.dto";
import { HudDto } from "../api/dtos";
@Injectable({
    providedIn: `root`
})
export class GameFacadeService{
    private readonly api = inject(GameApiService);
    private readonly eventBus = inject(GameEventBusService);

    readonly game = signal<GameStateDto | null>(null);
    readonly loading = signal<boolean>(false);
    readonly error = signal<string|null>(null);
    readonly hud = signal<HudDto | null>(null);
    readonly canMove = computed(()=>{
        const currentGame = this.game();
        return currentGame != null && !this.loading() && currentGame.status === `IN_PROGRESS`;
    });

    startGame(request:StartGameRequestDto): void{
        this.error.set(null);
        this.loading.set(true);
        this.game.set(null);
        this.hud.set(null);

        this.api.startGame(request)
            .pipe(finalize(()=>this.loading.set(false)))
            .subscribe({
                next: game => {
                    this.game.set(game);
                    this.getHud();
                },
                error: () =>{
                    this.error.set(`Couldn't start a new game`)
                }
            });
    }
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


    loadGame(gameId : string):void{
        this.error.set(null);
        this.loading.set(true);
        this.game.set(null);
        this.hud.set(null);
        this.api.getGame(gameId)
        .pipe(finalize(()=>this.loading.set(false)))
        .subscribe({
            next : game => {
                this.game.set(game);
                this.getHud();
            },
            error: () => this.error.set(`Couldn't load this game`)
        });
    }
    move(direction:Direction):void{
        const currentGame = this.game();
        if(currentGame == null || !this.canMove())return;
        this.error.set(null);
        this.loading.set(true);
        this.api.move(currentGame.gameId,{direction})
        .pipe(finalize(()=>this.loading.set(false)))
        .subscribe({
            next: (response : MoveResponseDto)=>{
                this.game.set(response.gameState);
                this.eventBus.publishMany(response.events);
            },
            error: ()=> this.error.set(`The move was not accepted . Plz try again`)
        })
    }

    restart():void{
        const currentGame = this.game();
        if(!currentGame)return;
        this.error.set(null);
        this.loading.set(true);

        this.api.restart(currentGame.gameId)
            .pipe(finalize(()=>this.loading.set(false)))
            .subscribe({
                next: (game) => {
                    this.game.set(game);
                    this.getHud();
                },
                error: () => {
                    this.error.set(`Couldn't restart the game`)
                }
            })
    }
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
                },
                error: () => {
                    this.error.set('Could not delete the game');
                }
            });
    }
    
}