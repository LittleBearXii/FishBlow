export interface TankConfig {
  goldFishCount: number;
  whaleCount: number;
  showGoldFish: boolean;
  showWhale: boolean;
  foodPerClick: number;
  eatToGrow: number;
  baseSpeed: number;
  swimProbability: number;
  showBubbles: boolean;
  tankColor: string;
  waterOpacity: number;
  spriteScale: number;
  autoRespawn: boolean;
  bgImageUrl: string;
}

export const DEFAULT_CONFIG: TankConfig = {
  goldFishCount: 8,
  whaleCount: 2,
  showGoldFish: true,
  showWhale: true,
  foodPerClick: 1,
  eatToGrow: 5,
  baseSpeed: 1.2,
  swimProbability: 0.3,
  showBubbles: true,
  tankColor: '#0a3d62',
  waterOpacity: 0.85,
  spriteScale: 2,
  autoRespawn: true,
  bgImageUrl: '',
};
