import Matter from 'matter-js';
import type { FishEntity } from '../types/fish';
import type { TankConfig } from '../types/config';

export const applySwimForce = (fish: FishEntity, config: TankConfig): void => {
  if (!fish.targetPoint || (fish.state !== 'swim' && fish.state !== 'hunt')) return;

  const dx = fish.targetPoint.x - fish.body.position.x;
  const dy = fish.targetPoint.y - fish.body.position.y;
  const distance = Math.hypot(dx, dy);

  if (distance < 5) return;

  const forceMagnitude = 0.0003 * config.baseSpeed * fish.speed;
  Matter.Body.applyForce(fish.body, fish.body.position, {
    x: (dx / distance) * forceMagnitude,
    y: (dy / distance) * forceMagnitude,
  });

  fish.facing = dx >= 0 ? 'right' : 'left';
};

export const applyDieForce = (fish: FishEntity): void => {
  Matter.Body.applyForce(fish.body, fish.body.position, { x: 0, y: -0.002 });
};
