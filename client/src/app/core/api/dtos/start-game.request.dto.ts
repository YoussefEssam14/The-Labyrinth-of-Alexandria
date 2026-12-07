export interface StartGameRequestDto {
  playerName: string;
  mazeId: number;
  level: string;
  seed: number | null;
}
