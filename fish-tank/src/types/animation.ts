import type { FishState } from './fish';

export const FRAME_DURATIONS: Record<FishState, number> = {
  idle: 200,
  swim: 100,
  die: 150,
  hunt: 100,
};
