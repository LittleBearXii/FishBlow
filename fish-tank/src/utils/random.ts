export const randomBetween = (min: number, max: number): number =>
  Math.random() * (max - min) + min;

export const randomInt = (min: number, max: number): number =>
  Math.floor(randomBetween(min, max + 1));

export const randomPoint = (
  width: number,
  height: number,
  margin = 40
): { x: number; y: number } => ({
  x: randomBetween(margin, width - margin),
  y: randomBetween(margin, height - margin),
});
