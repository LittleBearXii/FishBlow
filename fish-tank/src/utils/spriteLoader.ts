import type { CreatureType, FishState } from '../types/fish';

const FRAMES: Record<CreatureType, Record<FishState, number>> = {
  gold:  { idle: 4, swim: 7, die: 4, hunt: 7 },
  whale: { idle: 4, swim: 8, die: 5, hunt: 8 },
};

const SPRITE_ANIM: Record<FishState, string> = {
  idle: 'idle', swim: 'swim', die: 'die', hunt: 'swim',
};

export const getFrameCount = (creatureType: CreatureType, anim: FishState): number =>
  FRAMES[creatureType][anim];

export const getSpritePath = (creatureType: CreatureType, anim: FishState, frame: number): string => {
  const name = SPRITE_ANIM[anim];
  return `/sprites/${creatureType}/${name}/${name}_${frame + 1}.png`;
};

const getAllFramePaths = (creatureType: CreatureType, anim: FishState): string[] =>
  Array.from({ length: FRAMES[creatureType][anim] }, (_, i) => getSpritePath(creatureType, anim, i));

const imageCache = new Map<string, HTMLImageElement>();

export const getSpriteImage = (
  creatureType: CreatureType,
  anim: FishState,
  frame: number
): HTMLImageElement | undefined =>
  imageCache.get(getSpritePath(creatureType, anim, frame));

export const preloadSprites = (): Promise<void> => {
  const promises: Promise<void>[] = [];
  (['gold', 'whale'] as CreatureType[]).forEach((creatureType) => {
    (['idle', 'swim', 'die'] as FishState[]).forEach((anim) => {
      getAllFramePaths(creatureType, anim).forEach((src) => {
        if (imageCache.has(src)) return;
        const img = new Image();
        imageCache.set(src, img);
        promises.push(
          new Promise((resolve) => {
            img.onload = () => resolve();
            img.onerror = () => resolve();
            img.src = src;
          })
        );
      });
    });
  });
  return Promise.all(promises).then(() => {});
};
