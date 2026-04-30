import type Matter from 'matter-js';

export type FishState = 'idle' | 'swim' | 'die' | 'hunt';
export type CreatureType = 'gold' | 'whale';

export interface FishEntity {
  id: string;
  body: Matter.Body;
  state: FishState;
  frameIndex: number;
  frameTimer: number;
  facing: 'left' | 'right';
  targetPoint: { x: number; y: number } | null;
  scale: number;
  speed: number;
  isDying: boolean;
  idleTimer: number;
  idleTimeout: number;
  eatCount: number;
  killCount: number;
  creatureType: CreatureType;
  // Multiplayer fields (undefined for single-player AI fish)
  playerId?: string;
  playerName?: string;
  playerColor?: string;
  isLocal?: boolean;
  sizeLevel?: number;
  networkTarget?: { x: number; y: number };
}
