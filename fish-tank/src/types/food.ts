import type Matter from 'matter-js';

export interface FoodEntity {
  id: string;
  body: Matter.Body;
  el: HTMLDivElement;
}
