import { BaseGameEvent } from '../../../shared/models';

export interface EventDto extends BaseGameEvent {
  data: Record<string, unknown>;
}
