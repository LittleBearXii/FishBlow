import type { FishEntity } from '../types/fish';
import type { TankConfig } from '../types/config';
import { randomPoint, randomBetween } from '../utils/random';
import { ARRIVE_DISTANCE, IDLE_TO_SWIM_MAX_MS, IDLE_TO_SWIM_MIN_MS } from '../utils/constants';

export const updateFishAI = (
  fish: FishEntity,
  deltaMs: number,
  _config: TankConfig,
  width: number,
  height: number,
  foodPositions: ReadonlyArray<{ x: number; y: number }> = []
): void => {
  if (fish.isDying) return;

  if (foodPositions.length > 0) {
    fish.state = 'hunt';
    let nearest = foodPositions[0];
    let nearestDist = Math.hypot(nearest.x - fish.body.position.x, nearest.y - fish.body.position.y);
    for (let i = 1; i < foodPositions.length; i++) {
      const d = Math.hypot(foodPositions[i].x - fish.body.position.x, foodPositions[i].y - fish.body.position.y);
      if (d < nearestDist) { nearestDist = d; nearest = foodPositions[i]; }
    }
    fish.targetPoint = { x: nearest.x, y: nearest.y };
    return;
  }

  if (fish.state === 'hunt') {
    fish.state = 'idle';
    fish.targetPoint = null;
  }

  if (fish.state === 'idle') {
    fish.idleTimer += deltaMs;
    if (fish.idleTimer >= fish.idleTimeout) {
      fish.state = 'swim';
      fish.targetPoint = randomPoint(width, height);
      fish.idleTimer = 0;
      fish.idleTimeout = randomBetween(IDLE_TO_SWIM_MIN_MS, IDLE_TO_SWIM_MAX_MS);
    }
  } else if (fish.state === 'swim') {
    if (!fish.targetPoint) {
      fish.targetPoint = randomPoint(width, height);
      return;
    }
    const dx = fish.targetPoint.x - fish.body.position.x;
    const dy = fish.targetPoint.y - fish.body.position.y;
    const dist = Math.hypot(dx, dy);
    if (dist < ARRIVE_DISTANCE) {
      fish.state = 'idle';
      fish.targetPoint = null;
      fish.idleTimer = 0;
      fish.idleTimeout = randomBetween(IDLE_TO_SWIM_MIN_MS, IDLE_TO_SWIM_MAX_MS);
    }
  }
};
