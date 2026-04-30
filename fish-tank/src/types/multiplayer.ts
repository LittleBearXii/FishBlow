// fish-tank/src/types/multiplayer.ts
import type { FishState } from './fish';

export interface RemotePlayer {
  playerId: string;
  name: string;
  color: string;
}

export interface FishPositionData {
  playerId: string;
  x: number;
  y: number;
  flipX: boolean;
  state: FishState;
}

export interface FoodDropData {
  foodId: string;
  x: number;
  y: number;
  ownerId: string;
  ownerColor: string;
}

export interface FoodEatenData {
  foodId: string;
  eaterId: string;
  ownerId: string;
}

export interface FishDiedData {
  playerId: string;
}

export interface ChatMessageData {
  playerId: string;
  message: string;
}

export interface LocalPlayer {
  id: string;
  name: string;
  color: string;
}
