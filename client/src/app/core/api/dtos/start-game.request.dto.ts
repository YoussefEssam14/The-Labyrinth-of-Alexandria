export interface StartGameRequestDto {
  mazeId: number;
  level: string;
  seed: number | null;
}
