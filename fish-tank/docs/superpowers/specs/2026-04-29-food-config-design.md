# Food Config — Design Spec
**Date:** 2026-04-29

## Context

The fish tank currently has no food-related config. Food always spawns as a single pellet per click, and fish grow after every 5 food eaten (hardcoded). Users want to control both of these values.

---

## Config Changes

Add two fields to `TankConfig` in `src/types/config.ts`:

```ts
foodPerClick: number;  // 1–10, default 1
eatToGrow: number;     // 1–20, default 5
```

Update `DEFAULT_CONFIG` accordingly.

---

## Behavior

### Food per click
When the user clicks the tank, spawn `config.foodPerClick` pellets instead of 1. Each pellet is offset slightly from the click point (random ±15px in both x and y) so they don't stack exactly on top of each other. Physics properties, size, and appearance are identical to the current single pellet.

### Eat-to-grow count
In the collision handler in `FishTank.tsx`, replace the hardcoded `fish.eatCount % 5 === 0` with `fish.eatCount % config.eatToGrow === 0`. Read from `configRef.current` (already used for all other config reads in that handler).

---

## UI (ConfigPage)

Add a **Food** section card (same `rounded-xl bg-white/10 p-4 space-y-3` style as the Gold Fish / Whale cards) with:

- **Food per Click** — range slider min=1 max=10, bound to `config.foodPerClick`
- **Eats to Grow** — range slider min=1 max=20, bound to `config.eatToGrow`

Place the Food section between the Whale section and the Speed slider.

---

## Files to Change

| File | Change |
|------|--------|
| `src/types/config.ts` | Add `foodPerClick` and `eatToGrow` fields and defaults |
| `src/components/tank/FishTank.tsx` | Spawn N pellets on click; use `configRef.current.eatToGrow` in collision handler |
| `src/components/config/ConfigPage.tsx` | Add Food config section with two sliders |

---

## Verification

1. `npm run dev` — open tank
2. Click once → `foodPerClick` pellets appear scattered around click point
3. Change **Food per Click** slider to 5 → one click drops 5 pellets
4. Change **Eats to Grow** to 1 → fish grow after every single pellet eaten
5. `npm run build` — no TypeScript errors
