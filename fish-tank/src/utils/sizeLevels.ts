export const SIZE_LEVELS = [0.5, 0.75, 1.0, 1.5, 2.0] as const;
export const DEFAULT_SIZE_LEVEL = 3;
export const SIZE_LEVEL_COUNT = SIZE_LEVELS.length;

export function scaleForLevel(level: number): number {
  const clamped = Math.max(1, Math.min(level, SIZE_LEVEL_COUNT));
  return SIZE_LEVELS[clamped - 1];
}

export function growLevel(current: number): number {
  return Math.min(current + 1, SIZE_LEVEL_COUNT);
}

export function shrinkLevel(current: number): number {
  return Math.max(0, current - 1); // 0 signals death to caller
}
