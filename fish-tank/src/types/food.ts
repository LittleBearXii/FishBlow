import type Matter from 'matter-js';

export interface FoodEntity {
  id: string;
  body: Matter.Body;
  el: HTMLDivElement;
  // Multiplayer fields (undefined for single-player food)
  ownerId?: string;
  ownerColor?: string;
}
