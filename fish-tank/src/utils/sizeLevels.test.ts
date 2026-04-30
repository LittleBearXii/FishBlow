import { describe, it, expect } from 'vitest';
import { scaleForLevel, growLevel, shrinkLevel, DEFAULT_SIZE_LEVEL, SIZE_LEVEL_COUNT } from './sizeLevels';

describe('scaleForLevel', () => {
  it('returns 0.5 for level 1', () => expect(scaleForLevel(1)).toBe(0.5));
  it('returns 1.0 for level 3 (default)', () => expect(scaleForLevel(3)).toBe(1.0));
  it('returns 2.0 for level 5 (max)', () => expect(scaleForLevel(5)).toBe(2.0));
  it('clamps level below 1 to level 1', () => expect(scaleForLevel(0)).toBe(0.5));
  it('clamps level above 5 to level 5', () => expect(scaleForLevel(6)).toBe(2.0));
});

describe('growLevel', () => {
  it('increments level', () => expect(growLevel(3)).toBe(4));
  it('caps at max level', () => expect(growLevel(5)).toBe(5));
});

describe('shrinkLevel', () => {
  it('decrements level', () => expect(shrinkLevel(3)).toBe(2));
  it('returns 0 when shrinking from level 1 (signals death)', () => expect(shrinkLevel(1)).toBe(0));
  it('cannot shrink below 0', () => expect(shrinkLevel(0)).toBe(0));
});

describe('constants', () => {
  it('DEFAULT_SIZE_LEVEL is 3', () => expect(DEFAULT_SIZE_LEVEL).toBe(3));
  it('SIZE_LEVEL_COUNT is 5', () => expect(SIZE_LEVEL_COUNT).toBe(5));
});
