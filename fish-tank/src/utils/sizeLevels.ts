export const SIZE_LEVELS = [0.5, 0.75, 1.0, 1.5, 2.0] as const;
export const DEFAULT_SIZE_LEVEL = 3;
export const SIZE_LEVEL_COUNT = SIZE_LEVELS.length;

export function scaleForLevel(level: number): number {
  return SIZE_LEVELS[level - 1];
}

export function growLevel(current: number): number {
  return Math.min(current + 1, SIZE_LEVEL_COUNT);
}

export function shrinkLevel(current: number): number {
  return current - 1; // 0 signals death to caller
}
