import Matter from 'matter-js';
import type { CreatureType } from '../types/fish';
import { CREATURE_SIZES } from '../utils/constants';

export const createFishBody = (x: number, y: number, scale = 2, creatureType: CreatureType = 'gold') => {
  const { w, h } = CREATURE_SIZES[creatureType];
  return Matter.Bodies.rectangle(x, y, w * scale, h * scale, {
    frictionAir: 0.05,
    friction: 0,
    restitution: 0.6,
    density: 0.001,
    label: 'fish',
  });
};
