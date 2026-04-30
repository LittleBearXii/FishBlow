# Whale Creature Type — Design Spec
**Date:** 2026-04-29

## Context

The fish-tank project currently supports a single creature type (gold fish) with sprites hardcoded to `/sprites/gold/`. Whale sprites have been added at `/sprites/whale/` with slightly different frame counts (swim: 8 frames, die: 5 frames vs gold's 7 and 4). The goal is to add whale as a second creature type that coexists with gold fish in the same tank, with separate count and show/hide controls for each type.

---

## Architecture

Add `creatureType: 'gold' | 'whale'` to `FishEntity`. The single fish array (`fishesRef`) holds both types. All existing AI, physics, and rendering logic reuses unchanged — `creatureType` only affects sprite path resolution, frame count lookup, physics body size, and render visibility.

---

## Type Definitions

### `src/types/fish.ts`
Add field:
```ts
creatureType: 'gold' | 'whale';
```

### `src/types/config.ts`
Replace `fishCount: number` with:
```ts
goldFishCount: number;   // 0–50, default 8
whaleCount: number;      // 0–10, default 2
showGoldFish: boolean;   // default true
showWhale: boolean;      // default true
```

---

## Sprite Loader (`src/utils/spriteLoader.ts`)

- Update `FRAMES` from a flat `Record<FishState, number>` to a per-type record:
  ```ts
  const FRAMES: Record<CreatureType, Record<FishState, number>> = {
    gold:  { idle: 4, swim: 7, die: 4, hunt: 7 },
    whale: { idle: 4, swim: 8, die: 5, hunt: 8 },
  };
  ```
- Update sprite path: `/sprites/{creatureType}/{state}/{state}_{frame}.png`
- `preloadSprites()` iterates both creature types
- `getSpriteImage(creatureType, state, frame)` — add `creatureType` parameter

---

## Constants (`src/utils/constants.ts`)

Add per-type body dimensions:
```ts
export const CREATURE_SIZES: Record<CreatureType, { w: number; h: number }> = {
  gold:  { w: 16, h: 12 },
  whale: { w: 32, h: 20 },
};
```

---

## Physics Body (`src/physics/fishBody.ts`)

`createFishBody(x, y, scale, creatureType)` — use `CREATURE_SIZES[creatureType]` for rectangle dimensions instead of hardcoded `16 * scale, 12 * scale`.

---

## Tank Logic (`src/components/tank/FishTank.tsx`)

- **Spawn**: on mount, spawn `goldFishCount` gold entities + `whaleCount` whale entities, each with `creatureType` set
- **Render skip**: in the per-fish render step, skip canvas draw + hide the DOM element if the creature's type is hidden (`!showGoldFish` or `!showWhale`)
- **Respawn**: pass `creatureType` through to new entity on respawn
- **Sprite calls**: pass `fish.creatureType` to `getSpriteImage()`

---

## Config Store (`src/store/configStore.ts`)

Update defaults:
```ts
goldFishCount: 8,
whaleCount: 2,
showGoldFish: true,
showWhale: true,
```
Remove `fishCount`.

---

## Config UI (`src/components/config/ConfigPage.tsx`)

Add under fish controls:
- **Gold Fish Count** — range slider 0–50
- **Show Gold Fish** — toggle checkbox
- **Whale Count** — range slider 0–10
- **Show Whale** — toggle checkbox

Remove the old **Fish Count** slider.

---

## Verification

1. `npm run dev` — open tank, confirm both gold fish and whales appear and animate correctly
2. Toggle **Show Gold Fish** off — gold fish disappear, whales remain
3. Toggle **Show Whale** off — whales disappear, gold fish remain
4. Set **Whale Count** to 0 — no whales spawn
5. Set **Gold Fish Count** to 0 — no gold fish spawn
6. Feed food to both types — both hunt and eat
7. Let fish die — both types play die animation and respawn
8. `npm run build` — no TypeScript errors
