# Food Config Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add `foodPerClick` and `eatToGrow` config fields so users can control how many pellets drop per click and how many a fish must eat before growing.

**Architecture:** Add two fields to `TankConfig` and `DEFAULT_CONFIG`, update `handleTankClick` in `FishTank.tsx` to spawn N scattered pellets per click, replace the hardcoded `% 5` grow check with `% configRef.current.eatToGrow`, and add a Food section card to `ConfigPage.tsx`.

**Tech Stack:** React 19, TypeScript, Matter.js, Zustand, Vite, Tailwind CSS

**Spec:** `docs/superpowers/specs/2026-04-29-food-config-design.md`

---

## File Map

| File | Change |
|------|--------|
| `src/types/config.ts` | Add `foodPerClick: number` and `eatToGrow: number` to interface and defaults |
| `src/components/tank/FishTank.tsx` | Spawn N pellets on click (scattered ±15px); use `configRef.current.eatToGrow` in collision handler |
| `src/components/config/ConfigPage.tsx` | Add 🍖 Food section card with two sliders between Whale section and Speed slider |

---

## Task 1: Add food config fields to TankConfig

**Files:**
- Modify: `src/types/config.ts`

- [ ] **Step 1: Add `foodPerClick` and `eatToGrow` to TankConfig and DEFAULT_CONFIG**

Replace the full contents of `src/types/config.ts` with:

```ts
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
```

- [ ] **Step 2: Verify TypeScript compiles**

```bash
cd /home/wasupol/Documents/ForFun/VibeCode/fishBowl/fish-tank
npx tsc --noEmit 2>&1 | head -20
```

Expected: no errors (the new fields have defaults matching their types; no callers break).

---

## Task 2: Update FishTank — multi-pellet click and configurable grow threshold

**Files:**
- Modify: `src/components/tank/FishTank.tsx`

Two independent changes in this file.

- [ ] **Step 1: Replace `handleTankClick` to spawn N scattered pellets**

Find the `handleTankClick` callback. Currently it spawns exactly one food body at `(x, y)`. Replace the entire callback with:

```ts
  const handleTankClick = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    const engine = engineRef.current;
    const world = worldRef.current;
    const el = containerRef.current;
    if (!engine || !world || !el) return;

    const rect = el.getBoundingClientRect();
    const cx = e.clientX - rect.left;
    const cy = e.clientY - rect.top;

    const count = configRef.current.foodPerClick;
    for (let i = 0; i < count; i++) {
      const x = cx + (Math.random() * 30 - 15);
      const y = cy + (Math.random() * 30 - 15);
      const id = `food-${foodCounterRef.current++}`;
      const body = Matter.Bodies.circle(x, y, 5, {
        label: 'food',
        restitution: 0,
        frictionAir: 0.01,
        density: 0.002,
      });
      Matter.World.add(world, body);

      const div = document.createElement('div');
      div.style.cssText =
        'position:absolute;width:10px;height:10px;border-radius:50%;background:#c8853a;transform:translate(-50%,-50%);pointer-events:none;';
      el.appendChild(div);

      foodRef.current.set(id, { id, body, el: div });
    }
  }, []);
```

Note: uses `configRef.current.foodPerClick` (already the pattern used throughout this component for live config reads inside callbacks).

- [ ] **Step 2: Replace hardcoded grow threshold in collision handler**

In the `Matter.Events.on(engine, 'collisionStart', ...)` handler (inside the init `useEffect`), find:

```ts
            if (fish.eatCount % 5 === 0) {
```

Replace with:

```ts
            if (fish.eatCount % configRef.current.eatToGrow === 0) {
```

- [ ] **Step 3: Verify TypeScript compiles clean**

```bash
npx tsc --noEmit 2>&1 | head -20
```

Expected: no errors.

---

## Task 3: Add Food section to ConfigPage

**Files:**
- Modify: `src/components/config/ConfigPage.tsx`

- [ ] **Step 1: Insert Food section card between Whale section and Base Speed**

Find the `{/* Base Speed */}` label block (starts with `<label className="block">` and has `Speed:` text). Insert the following **before** that block:

```tsx
          {/* Food */}
          <div className="rounded-xl bg-white/10 p-4 space-y-3">
            <span className="font-semibold text-sm">🍖 Food</span>
            <label className="block">
              <span className="mb-1 block text-sm opacity-80">
                Per Click: <strong>{config.foodPerClick}</strong>
              </span>
              <input
                type="range"
                min={1}
                max={10}
                value={config.foodPerClick}
                onChange={(e) => updateConfig({ foodPerClick: Number(e.target.value) })}
                className="w-full"
              />
            </label>
            <label className="block">
              <span className="mb-1 block text-sm opacity-80">
                Eats to Grow: <strong>{config.eatToGrow}</strong>
              </span>
              <input
                type="range"
                min={1}
                max={20}
                value={config.eatToGrow}
                onChange={(e) => updateConfig({ eatToGrow: Number(e.target.value) })}
                className="w-full"
              />
            </label>
          </div>

```

- [ ] **Step 2: Verify TypeScript compiles clean with zero errors**

```bash
npx tsc --noEmit 2>&1
```

Expected: no errors.

- [ ] **Step 3: Build check**

```bash
npm run build 2>&1 | tail -8
```

Expected: build completes with no errors.

---

## Task 4: End-to-end verification

- [ ] **Step 1: Start dev server**

```bash
npm run dev
```

Open `http://localhost:5173`.

- [ ] **Step 2: Test default behavior unchanged**

Click tank once → 1 food pellet drops (default `foodPerClick = 1`). Fish grow after eating 5 pellets (default `eatToGrow = 5`).

- [ ] **Step 3: Test Food per Click**

Go to `/config`, drag **Per Click** to 5. Return to tank, click once → 5 pellets appear scattered around click point.

- [ ] **Step 4: Test Eats to Grow**

Drag **Eats to Grow** to 1. Return to tank, drop food, let a fish eat one pellet → fish visibly grows immediately.

- [ ] **Step 5: Edge case — foodPerClick = 1 still works**

Set **Per Click** back to 1. Click tank → exactly 1 pellet drops.
