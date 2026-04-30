import type { CreatureType } from '../types/fish';

export const IDLE_TO_SWIM_MIN_MS = 2000;
export const IDLE_TO_SWIM_MAX_MS = 5000;
export const ARRIVE_DISTANCE = 20;

export const CREATURE_SIZES: Record<CreatureType, { w: number; h: number }> = {
  gold:  { w: 16, h: 12 },
  whale: { w: 32, h: 20 },
};
