# Multiplayer Fish Tank — Design Spec

**Date:** 2026-04-30  
**Status:** Approved

---

## Context

The fish tank is currently a single-player simulation. This spec adds real-time multiplayer so multiple users can share the same tank. Each user is represented by a goldfish with their name displayed below it. Users click to drop food; eating your own food grows your fish, eating another player's food shrinks it. A fish that shrinks to minimum size dies and respawns.

---

## Architecture

**Approach: Client-side physics + Socket.io event relay**

Each client runs its own Matter.js physics loop (existing code, unchanged). The server relays discrete events only — no physics, no game logic, no database. Server state is in-memory and lives as long as the room is open.

```
Browser (Player A)          Node.js Server           Browser (Player B)
  React + Matter.js    ⇄    Socket.io rooms    ⇄    React + Matter.js
  Own fish: local physics    Relay events only        Own fish: local physics
  Others: render at pos      No DB needed             Others: render at pos
```

### Events (all relayed by server, no server logic)

| Event | Sender | Payload | Effect on all clients |
|---|---|---|---|
| `player:join` | joining client | `playerId, name, color` | spawn fish with name label |
| `player:leave` | server (on disconnect) | `playerId` | remove fish from tank |
| `fish:position` | each client (100ms) | `playerId, x, y, flipX` | update remote fish sprite position |
| `food:drop` | clicking client | `foodId, x, y, ownerId, ownerColor` | spawn food pellet in local physics |
| `food:eaten` | colliding client | `foodId, eaterId, ownerId` | remove food; grow or shrink eater |
| `fish:died` | colliding client | `playerId` | play die animation; respawn after 3s at default size |

---

## Room & Join Flow

1. **Home page (`/`)** — "Create New Tank" button generates a room ID (e.g. `abc-123`) and redirects to `/tank/abc-123/join`. Or paste a room link and join.
2. **Join page (`/tank/:roomId/join`)** — player enters their name and picks a color from a palette (5–6 preset colors). Submits → redirected to `/tank/:roomId`.
3. **Tank page (`/tank/:roomId`)** — full-screen tank. Share link (`/tank/:roomId`) shown in corner so host can invite others.

Fish color is **player-chosen** from a fixed palette on the join screen. Two players may pick the same color — this is allowed. Food ownership is tracked by `playerId` (not color), so the grow/shrink mechanic is always correct even when colors match.

---

## Game Mechanics

### Food

- Click anywhere on the tank → drops N food pellets at click position (N = existing `foodPerClick` config).
- Food pellets are **tinted** the owner's chosen color (CSS filter or colored canvas sprite overlay).
- Each pellet has a unique `foodId` (UUID) assigned by the dropping client.

### Grow / Shrink

- **Eating own food** (pellet `ownerId === local playerId`): contributes to the existing eat counter. Every `eatToGrow` pellets → scale up one step.
- **Eating another player's food** (pellet `ownerId !== local playerId`): immediately shrink one step.
- **Size steps** (5 levels):
  - Level 1: `0.5×` (minimum — next shrink triggers death)
  - Level 2: `0.75×`
  - Level 3: `1.0×` (spawn default)
  - Level 4: `1.5×`
  - Level 5: `2.0×` (maximum)
- Shrinking below level 1 → emit `fish:died`, play die animation, respawn at level 3 after 3 seconds.

### Eat detection

- Only the **local client** detects collisions for its own fish (existing Matter.js collision handler in `FishTank.tsx`).
- On collision with a food body: check `food.ownerId`:
  - Own food → increment eat counter (existing grow logic, extended with size levels)
  - Enemy food → decrement size level; if below min → trigger death
- Emit `food:eaten` so all clients remove the pellet and update the eater's displayed size.

### Remote fish rendering

- Remote fish are rendered using the existing `Fish.tsx` component with `isLocal: false`.
- Positions are updated from `fish:position` broadcasts (100ms interval).
- Remote fish do **not** run `useFishAI` — they are positioned directly via DOM refs.
- Name label (player name) floats below the fish sprite using a `<div>` overlay, same as existing DOM-based rendering.

---

## Project Structure

```
fishBowl/
├── fish-tank/              ← existing React app (extended)
│   └── src/
│       ├── hooks/
│       │   └── useMultiplayer.ts     ← NEW: Socket.io client hook
│       ├── pages/
│       │   ├── HomePage.tsx          ← NEW: create / join tank UI
│       │   └── JoinPage.tsx          ← NEW: name + color picker
│       ├── types/
│       │   └── multiplayer.ts        ← NEW: event type definitions
│       └── ... (existing files modified — see below)
└── server/                 ← NEW: Node.js + Socket.io backend
    ├── src/
    │   └── index.ts        ← room management + event relay
    ├── package.json
    └── tsconfig.json
```

### Modified existing files

| File | Change |
|---|---|
| `src/App.tsx` | Add routes: `/`, `/tank/:roomId/join`, `/tank/:roomId` |
| `src/types/fish.ts` | Add `playerId`, `playerName`, `playerColor`, `isLocal` fields |
| `src/types/food.ts` | Add `ownerId`, `ownerColor`, `foodId` fields |
| `src/components/tank/Fish.tsx` | Render name label below sprite |
| `src/components/tank/FishTank.tsx` | Extend collision handler (grow/shrink by food owner); render remote fish at broadcast positions; emit food/eat/position events via `useMultiplayer` |
| `src/store/fishStore.ts` | Add remote player fish management |
| `src/pages/TankPage.tsx` | Pass `useMultiplayer` hook into `FishTank` |

### Unchanged

- `src/hooks/useFishAI.ts` — local fish AI runs exactly as today
- `src/physics/` — all physics code unchanged
- `src/utils/` — unchanged
- `sprites/` — unchanged

---

## Server Design (`server/src/index.ts`)

- **Stack:** Node.js + TypeScript + `socket.io` + `nanoid` (room ID generation)
- **Rooms:** `Map<roomId, Set<playerId>>` — in-memory, no persistence
- **On connect:** client sends `player:join` with `{ roomId, name, color }`. Server adds to room, broadcasts to others, sends back current player list.
- **On `food:drop`:** relay to all in room (including sender for consistency).
- **On `food:eaten`:** relay to all in room.
- **On `fish:position`:** relay to all in room except sender.
- **On `fish:died`:** relay to all in room.
- **On disconnect:** emit `player:leave` to room, remove from room map.

---

## Verification

1. **Local dev:** run `npm run dev` in `server/` (port 3001) and `npm run dev` in `fish-tank/` (port 5173, proxied to 3001 via Vite config).
2. Open two browser tabs at `http://localhost:5173/`.
3. Tab A: Create a new tank → enter name "Alice" + red color → Dive In.
4. Tab B: Paste the tank URL → enter name "Bob" + blue color → Dive In.
5. Verify: both tabs show two fish with name labels.
6. Tab A: Click to drop food → verify red pellets appear in both tabs.
7. Tab B: Steer Bob's fish to eat Alice's red food → verify Bob shrinks in both tabs.
8. Tab A: Eat own red food 5 times → verify Alice grows in both tabs.
9. Shrink Bob to level 1, eat one more enemy pellet → verify die animation + 3s respawn in both tabs.
10. Close Tab B → verify Bob's fish disappears from Tab A.
