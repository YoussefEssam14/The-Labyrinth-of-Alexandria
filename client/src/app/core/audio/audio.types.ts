export type SoundEffectId =
  | 'ui-blip'
  | 'gem-collect'
  | 'life-loss'
  | 'teleport'
  | 'well-fall'
  | 'victory'
  | 'defeat';

export interface AudioPreferences {
  musicEnabled: boolean;
  sfxEnabled: boolean;
  muted: boolean;
}
