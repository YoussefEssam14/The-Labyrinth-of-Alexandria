/** Sound effects that have a dedicated per-theme `.wav` asset. */
export type ThemedSoundEffectId =
  'step' | 'wall-bump' | 'caught' | 'well-fall' | 'gem-collect' | 'portal' | 'win' | 'lose';

/** Global sound effects & legacy PR aliases mapped cleanly onto themed tracks. */
export type GlobalSoundEffectId =
  'ui-blip' | 'low-health' | 'life-loss' | 'teleport' | 'victory' | 'defeat';

export type SoundEffectId = ThemedSoundEffectId | GlobalSoundEffectId;

export interface AudioPreferences {
  musicEnabled: boolean;
  sfxEnabled: boolean;
  muted: boolean;
}
