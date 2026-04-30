# Multiplayer Fish Tank Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add real-time multiplayer to the fish tank — each user is a named goldfish, drops colored food, grows from own food and shrinks from enemy food.

**Architecture:** Client-side physics + Socket.io event relay. Each client runs its own Matter.js loop; the Node.js server relays 6 discrete events (join, leave, position, food:drop, food:eaten, fish:died) with no server-side physics. Remote fish are rendered as sensor bodies positioned via socket broadcasts.

**Tech Stack:** socket.io (server), socket.io-client (React), nanoid (room IDs), vitest (server tests), tsx (run TS server), React Router state (join → tank handoff)

---

## File Map

**New files:**
- `server/package.json` — Node.js server package
- `server/tsconfig.json` — TS config for server
- `server/src/index.ts` — Socket.io server, room relay
- `server/src/rooms.ts` — pure room management functions (testable)
- `server/src/rooms.test.ts` — vitest unit tests for rooms.ts
- `fish-tank/src/types/multiplayer.ts` — socket event type definitions
- `fish-tank/src/utils/sizeLevels.ts` — grow/shrink level helpers
- `fish-tank/src/utils/sizeLevels.test.ts` — vitest tests
- `fish-tank/src/hooks/useMultiplayer.ts` — Socket.io client hook
- `fish-tank/src/pages/HomePage.tsx` — create/join tank UI
- `fish-tank/src/pages/JoinPage.tsx` — name + color picker

**Modified files:**
- `fish-tank/src/types/fish.ts` — add `playerId?`, `playerName?`, `playerColor?`, `isLocal?`, `sizeLevel`
- `fish-tank/src/types/food.ts` — add `ownerId?`, `ownerColor?`
- `fish-tank/src/components/tank/Fish.tsx` — add name label below sprite
- `fish-tank/src/components/tank/FishTank.tsx` — multiplayer integration (food ownership, remote fish, socket wiring)
- `fish-tank/src/pages/TankPage.tsx` — receive room params, pass to FishTank, show share link
- `fish-tank/src/App.tsx` — add routes `/`, `/tank/:roomId/join`, `/tank/:roomId`
- `fish-tank/vite.config.ts` — add Socket.io proxy to port 3001

---

## Task 0: Gitignore for brainstorm artifacts

**Files:**
- Modify: `.gitignore` (repo root)

- [ ] **Step 1: Add .superpowers/ to .gitignore**

Check if `.gitignore` exists at the repo root. If not, create it. Add:

```
.superpowers/
```

- [ ] **Step 2: Commit**

```bash
command git add .gitignore
command git commit -m "chore: ignore .superpowers/ brainstorm artifacts"
```

---

## Task 1: Server package setup

**Files:**
- Create: `server/package.json`
- Create: `server/tsconfig.json`

- [ ] **Step 1: Create server directory and package.json**

```json
// server/package.json
{
  "name": "fishbowl-server",
  "version": "0.0.0",
  "private": true,
  "type": "module",
  "scripts": {
    "dev": "tsx watch src/index.ts",
    "test": "vitest run"
  },
  "dependencies": {
    "nanoid": "^5.0.9",
    "socket.io": "^4.8.1"
  },
  "devDependencies": {
    "@types/node": "^24.12.2",
    "tsx": "^4.19.2",
    "typescript": "~5.7.3",
    "vitest": "^2.1.9"
  }
}
```

- [ ] **Step 2: Create server/tsconfig.json**

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "NodeNext",
    "moduleResolution": "NodeNext",
    "strict": true,
    "outDir": "dist",
    "rootDir": "src"
  },
  "include": ["src"]
}
```

- [ ] **Step 3: Install server dependencies**

```bash
cd server && npm install
```

Expected: `node_modules/` created, no errors.

- [ ] **Step 4: Install socket.io-client in fish-tank**

```bash
cd fish-tank && npm install socket.io-client
```

Expected: `socket.io-client` in `fish-tank/node_modules/`, no errors.

- [ ] **Step 5: Add vitest to fish-tank devDependencies**

```bash
cd fish-tank && npm install --save-dev vitest
```

- [ ] **Step 6: Commit**

```bash
command git add server/package.json server/tsconfig.json fish-tank/package.json fish-tank/package-lock.json
command git commit -m "chore: add server package and socket.io-client to fish-tank"
```

---

## Task 2: Shared event types

**Files:**
- Create: `fish-tank/src/types/multiplayer.ts`

- [ ] **Step 1: Create multiplayer.ts**

```typescript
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

export interface LocalPlayer {
  id: string;
  name: string;
  color: string;
}
```

- [ ] **Step 2: Commit**

```bash
command git add fish-tank/src/types/multiplayer.ts
command git commit -m "feat: add multiplayer event type definitions"
```

---

## Task 3: Size levels utility + extend fish/food types

**Files:**
- Create: `fish-tank/src/utils/sizeLevels.ts`
- Create: `fish-tank/src/utils/sizeLevels.test.ts`
- Modify: `fish-tank/src/types/fish.ts`
- Modify: `fish-tank/src/types/food.ts`

- [ ] **Step 1: Write failing tests for sizeLevels**

```typescript
// fish-tank/src/utils/sizeLevels.test.ts
import { describe, it, expect } from 'vitest';
import { scaleForLevel, growLevel, shrinkLevel, DEFAULT_SIZE_LEVEL, SIZE_LEVEL_COUNT } from './sizeLevels';

describe('scaleForLevel', () => {
  it('returns 0.5 for level 1', () => expect(scaleForLevel(1)).toBe(0.5));
  it('returns 1.0 for level 3 (default)', () => expect(scaleForLevel(3)).toBe(1.0));
  it('returns 2.0 for level 5 (max)', () => expect(scaleForLevel(5)).toBe(2.0));
});

describe('growLevel', () => {
  it('increments level', () => expect(growLevel(3)).toBe(4));
  it('caps at max level', () => expect(growLevel(5)).toBe(5));
});

describe('shrinkLevel', () => {
  it('decrements level', () => expect(shrinkLevel(3)).toBe(2));
  it('returns 0 when shrinking from level 1 (signals death)', () => expect(shrinkLevel(1)).toBe(0));
});

describe('constants', () => {
  it('DEFAULT_SIZE_LEVEL is 3', () => expect(DEFAULT_SIZE_LEVEL).toBe(3));
  it('SIZE_LEVEL_COUNT is 5', () => expect(SIZE_LEVEL_COUNT).toBe(5));
});
```

- [ ] **Step 2: Run tests to confirm they fail**

```bash
cd fish-tank && npx vitest run src/utils/sizeLevels.test.ts
```

Expected: FAIL — `Cannot find module './sizeLevels'`

- [ ] **Step 3: Implement sizeLevels.ts**

```typescript
// fish-tank/src/utils/sizeLevels.ts
export const SIZE_LEVELS = [0.5, 0.75, 1.0, 1.5, 2.0] as const;
export const DEFAULT_SIZE_LEVEL = 3;
export const SIZE_LEVEL_COUNT = SIZE_LEVELS.length;

export function scaleForLevel(level: number): number {
  return SIZE_LEVELS[level - 1];
}

export function growLevel(current: number): number {
  return Math.min(current + 1, SIZE_LEVEL_COUNT);
}

export function shrinkLevel(current: number): number {
  return current - 1; // 0 signals death to caller
}
```

- [ ] **Step 4: Run tests — expect PASS**

```bash
cd fish-tank && npx vitest run src/utils/sizeLevels.test.ts
```

Expected: All 7 tests pass.

- [ ] **Step 5: Extend FishEntity type**

Replace the entire content of `fish-tank/src/types/fish.ts`:

```typescript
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
  creatureType: CreatureType;
  // Multiplayer fields (undefined for single-player AI fish)
  playerId?: string;
  playerName?: string;
  playerColor?: string;
  isLocal?: boolean;
  sizeLevel?: number;
}
```

- [ ] **Step 6: Extend FoodEntity type**

Replace the entire content of `fish-tank/src/types/food.ts`:

```typescript
import type Matter from 'matter-js';

export interface FoodEntity {
  id: string;
  body: Matter.Body;
  el: HTMLDivElement;
  // Multiplayer fields (undefined for single-player food)
  ownerId?: string;
  ownerColor?: string;
}
```

- [ ] **Step 7: Commit**

```bash
command git add fish-tank/src/utils/sizeLevels.ts fish-tank/src/utils/sizeLevels.test.ts fish-tank/src/types/fish.ts fish-tank/src/types/food.ts
command git commit -m "feat: add size level system and extend fish/food types for multiplayer"
```

---

## Task 4: Server rooms.ts + tests

**Files:**
- Create: `server/src/rooms.ts`
- Create: `server/src/rooms.test.ts`

- [ ] **Step 1: Write failing tests**

```typescript
// server/src/rooms.test.ts
import { describe, it, expect, beforeEach } from 'vitest';
import { createRoomStore, joinRoom, leaveRoom, getPlayers, roomExists } from './rooms.js';

describe('room management', () => {
  let store: ReturnType<typeof createRoomStore>;

  beforeEach(() => {
    store = createRoomStore();
  });

  it('joinRoom adds player to room', () => {
    joinRoom(store, 'room1', { playerId: 'p1', name: 'Alice', color: '#f00' });
    expect(getPlayers(store, 'room1')).toHaveLength(1);
  });

  it('joinRoom creates room implicitly', () => {
    expect(roomExists(store, 'room1')).toBe(false);
    joinRoom(store, 'room1', { playerId: 'p1', name: 'Alice', color: '#f00' });
    expect(roomExists(store, 'room1')).toBe(true);
  });

  it('getPlayers returns all players in room', () => {
    joinRoom(store, 'room1', { playerId: 'p1', name: 'Alice', color: '#f00' });
    joinRoom(store, 'room1', { playerId: 'p2', name: 'Bob', color: '#00f' });
    const players = getPlayers(store, 'room1');
    expect(players).toHaveLength(2);
    expect(players.map((p) => p.name)).toContain('Alice');
    expect(players.map((p) => p.name)).toContain('Bob');
  });

  it('leaveRoom removes player', () => {
    joinRoom(store, 'room1', { playerId: 'p1', name: 'Alice', color: '#f00' });
    joinRoom(store, 'room1', { playerId: 'p2', name: 'Bob', color: '#00f' });
    leaveRoom(store, 'room1', 'p1');
    expect(getPlayers(store, 'room1')).toHaveLength(1);
  });

  it('leaveRoom deletes room when last player leaves', () => {
    joinRoom(store, 'room1', { playerId: 'p1', name: 'Alice', color: '#f00' });
    leaveRoom(store, 'room1', 'p1');
    expect(roomExists(store, 'room1')).toBe(false);
  });

  it('getPlayers returns empty array for unknown room', () => {
    expect(getPlayers(store, 'unknown')).toEqual([]);
  });
});
```

- [ ] **Step 2: Run tests — expect FAIL**

```bash
cd server && npm test
```

Expected: FAIL — `Cannot find module './rooms.js'`

- [ ] **Step 3: Implement rooms.ts**

```typescript
// server/src/rooms.ts
export interface PlayerInfo {
  playerId: string;
  name: string;
  color: string;
}

export type RoomStore = Map<string, Map<string, PlayerInfo>>;

export function createRoomStore(): RoomStore {
  return new Map();
}

export function joinRoom(store: RoomStore, roomId: string, player: PlayerInfo): void {
  if (!store.has(roomId)) store.set(roomId, new Map());
  store.get(roomId)!.set(player.playerId, player);
}

export function leaveRoom(store: RoomStore, roomId: string, playerId: string): void {
  const room = store.get(roomId);
  if (!room) return;
  room.delete(playerId);
  if (room.size === 0) store.delete(roomId);
}

export function getPlayers(store: RoomStore, roomId: string): PlayerInfo[] {
  return Array.from(store.get(roomId)?.values() ?? []);
}

export function roomExists(store: RoomStore, roomId: string): boolean {
  return store.has(roomId);
}
```

- [ ] **Step 4: Run tests — expect PASS**

```bash
cd server && npm test
```

Expected: All 6 tests pass.

- [ ] **Step 5: Commit**

```bash
command git add server/src/rooms.ts server/src/rooms.test.ts
command git commit -m "feat: server room management with tests"
```

---

## Task 5: Server Socket.io event handlers

**Files:**
- Create: `server/src/index.ts`

- [ ] **Step 1: Create server/src/index.ts**

```typescript
// server/src/index.ts
import { createServer } from 'http';
import { Server } from 'socket.io';
import { createRoomStore, joinRoom, leaveRoom, getPlayers } from './rooms.js';
import type { PlayerInfo } from './rooms.js';

interface JoinPayload extends PlayerInfo { roomId: string }
interface PositionPayload { playerId: string; x: number; y: number; flipX: boolean; state: string }
interface FoodDropPayload { foodId: string; x: number; y: number; ownerId: string; ownerColor: string }
interface FoodEatenPayload { foodId: string; eaterId: string; ownerId: string }
interface FishDiedPayload { playerId: string }

const store = createRoomStore();
const httpServer = createServer();
const io = new Server(httpServer, { cors: { origin: '*' } });

io.on('connection', (socket) => {
  let currentRoom: string | null = null;
  let currentPlayerId: string | null = null;

  socket.on('player:join', ({ roomId, playerId, name, color }: JoinPayload) => {
    currentRoom = roomId;
    currentPlayerId = playerId;
    const others = getPlayers(store, roomId);
    joinRoom(store, roomId, { playerId, name, color });
    socket.join(roomId);
    socket.emit('room:state', others);
    socket.to(roomId).emit('player:join', { playerId, name, color });
  });

  socket.on('fish:position', (data: PositionPayload) => {
    if (currentRoom) socket.to(currentRoom).emit('fish:position', data);
  });

  socket.on('food:drop', (data: FoodDropPayload) => {
    if (currentRoom) io.to(currentRoom).emit('food:drop', data);
  });

  socket.on('food:eaten', (data: FoodEatenPayload) => {
    if (currentRoom) io.to(currentRoom).emit('food:eaten', data);
  });

  socket.on('fish:died', (data: FishDiedPayload) => {
    if (currentRoom) io.to(currentRoom).emit('fish:died', data);
  });

  socket.on('disconnect', () => {
    if (!currentRoom || !currentPlayerId) return;
    leaveRoom(store, currentRoom, currentPlayerId);
    socket.to(currentRoom).emit('player:leave', { playerId: currentPlayerId });
  });
});

const PORT = process.env.PORT ? parseInt(process.env.PORT) : 3001;
httpServer.listen(PORT, () => console.log(`Server on port ${PORT}`));
```

- [ ] **Step 2: Test server starts**

```bash
cd server && npm run dev
```

Expected: `Server on port 3001` printed, no errors. Stop with Ctrl+C.

- [ ] **Step 3: Commit**

```bash
command git add server/src/index.ts
command git commit -m "feat: Socket.io server with room relay"
```

---

## Task 6: useMultiplayer hook

**Files:**
- Create: `fish-tank/src/hooks/useMultiplayer.ts`

- [ ] **Step 1: Create useMultiplayer.ts**

```typescript
// fish-tank/src/hooks/useMultiplayer.ts
import { useEffect, useRef, useState } from 'react';
import { io, type Socket } from 'socket.io-client';
import type { RemotePlayer, FishPositionData, FoodDropData, FoodEatenData, FishDiedData, LocalPlayer } from '../types/multiplayer';

interface UseMultiplayerOptions {
  roomId: string | null;
  localPlayer: LocalPlayer | null;
  onPlayerJoin: (player: RemotePlayer) => void;
  onPlayerLeave: (playerId: string) => void;
  onRoomState: (players: RemotePlayer[]) => void;
  onFoodDrop: (data: FoodDropData) => void;
  onFoodEaten: (data: FoodEatenData) => void;
  onFishPosition: (data: FishPositionData) => void;
  onFishDied: (data: FishDiedData) => void;
}

export interface MultiplayerEmitters {
  emitPosition: (x: number, y: number, flipX: boolean, state: string) => void;
  emitFoodDrop: (foodId: string, x: number, y: number, ownerColor: string) => void;
  emitFoodEaten: (foodId: string, eaterId: string, ownerId: string) => void;
  emitFishDied: (playerId: string) => void;
}

export function useMultiplayer(options: UseMultiplayerOptions): { isConnected: boolean } & MultiplayerEmitters {
  const [isConnected, setIsConnected] = useState(false);
  const socketRef = useRef<Socket | null>(null);
  const optsRef = useRef(options);
  optsRef.current = options;

  useEffect(() => {
    if (!options.roomId || !options.localPlayer) return;
    const socket = io({ path: '/socket.io' });
    socketRef.current = socket;

    socket.on('connect', () => {
      setIsConnected(true);
      socket.emit('player:join', {
        roomId: options.roomId,
        playerId: options.localPlayer!.id,
        name: options.localPlayer!.name,
        color: options.localPlayer!.color,
      });
    });

    socket.on('disconnect', () => setIsConnected(false));
    socket.on('room:state', (players: RemotePlayer[]) => optsRef.current.onRoomState(players));
    socket.on('player:join', (p: RemotePlayer) => optsRef.current.onPlayerJoin(p));
    socket.on('player:leave', ({ playerId }: { playerId: string }) => optsRef.current.onPlayerLeave(playerId));
    socket.on('food:drop', (d: FoodDropData) => optsRef.current.onFoodDrop(d));
    socket.on('food:eaten', (d: FoodEatenData) => optsRef.current.onFoodEaten(d));
    socket.on('fish:position', (d: FishPositionData) => optsRef.current.onFishPosition(d));
    socket.on('fish:died', (d: FishDiedData) => optsRef.current.onFishDied(d));

    return () => { socket.disconnect(); socketRef.current = null; };
  }, [options.roomId, options.localPlayer?.id]);

  const emitPosition = (x: number, y: number, flipX: boolean, state: string) => {
    if (!socketRef.current || !options.localPlayer) return;
    socketRef.current.emit('fish:position', { playerId: options.localPlayer.id, x, y, flipX, state });
  };

  const emitFoodDrop = (foodId: string, x: number, y: number, ownerColor: string) => {
    if (!socketRef.current || !options.localPlayer) return;
    socketRef.current.emit('food:drop', { foodId, x, y, ownerId: options.localPlayer.id, ownerColor });
  };

  const emitFoodEaten = (foodId: string, eaterId: string, ownerId: string) => {
    socketRef.current?.emit('food:eaten', { foodId, eaterId, ownerId });
  };

  const emitFishDied = (playerId: string) => {
    socketRef.current?.emit('fish:died', { playerId });
  };

  return { isConnected, emitPosition, emitFoodDrop, emitFoodEaten, emitFishDied };
}
```

- [ ] **Step 2: Commit**

```bash
command git add fish-tank/src/hooks/useMultiplayer.ts
command git commit -m "feat: useMultiplayer Socket.io client hook"
```

---

## Task 7: Fish component — name label

**Files:**
- Modify: `fish-tank/src/components/tank/Fish.tsx`

- [ ] **Step 1: Update Fish.tsx to render player name label**

Replace the entire file:

```tsx
// fish-tank/src/components/tank/Fish.tsx
import { memo, useCallback, useRef } from 'react';
import type { FishEntity } from '../../types/fish';
import { CREATURE_SIZES } from '../../utils/constants';

export interface FishDomRefs {
  button: HTMLButtonElement;
  canvas: HTMLCanvasElement;
}

interface FishProps {
  entity: FishEntity;
  onKill: (id: string) => void;
  onRef: (id: string, refs: FishDomRefs | null) => void;
}

export const Fish = memo(({ entity, onKill, onRef }: FishProps) => {
  const buttonRef = useRef<HTMLButtonElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const setButtonRef = useCallback(
    (el: HTMLButtonElement | null) => {
      buttonRef.current = el;
      if (el && canvasRef.current) {
        onRef(entity.id, { button: el, canvas: canvasRef.current });
      } else if (!el) {
        onRef(entity.id, null);
      }
    },
    [entity.id, onRef]
  );

  const setCanvasRef = useCallback(
    (el: HTMLCanvasElement | null) => {
      canvasRef.current = el;
      if (el && buttonRef.current) {
        onRef(entity.id, { button: buttonRef.current, canvas: el });
      }
    },
    [entity.id, onRef]
  );

  const handleClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (entity.isDying) return;
    onKill(entity.id);
  };

  const { x, y } = entity.body.position;
  const sizes = CREATURE_SIZES[entity.creatureType];
  const w = sizes.w * 2 * entity.scale;
  const h = sizes.h * 2 * entity.scale;

  return (
    <button
      ref={setButtonRef}
      type="button"
      onClick={handleClick}
      className="absolute cursor-pointer border-0 bg-transparent p-0"
      style={{ left: x - w / 2, top: y - h / 2, width: w, height: h, transformOrigin: 'center center' }}
      aria-label={entity.playerName ?? 'fish'}
    >
      <canvas
        ref={setCanvasRef}
        width={w}
        height={h}
        style={{ display: 'block', imageRendering: 'pixelated' }}
      />
      {entity.playerName && (
        <div
          style={{
            position: 'absolute',
            bottom: -16,
            left: '50%',
            transform: 'translateX(-50%)',
            whiteSpace: 'nowrap',
            fontSize: 10,
            color: entity.playerColor ?? '#fff',
            background: 'rgba(0,0,0,0.5)',
            borderRadius: 3,
            padding: '1px 4px',
            pointerEvents: 'none',
          }}
        >
          {entity.playerName}
        </div>
      )}
    </button>
  );
});
```

- [ ] **Step 2: Commit**

```bash
command git add fish-tank/src/components/tank/Fish.tsx
command git commit -m "feat: add player name label to Fish component"
```

---

## Task 8: HomePage

**Files:**
- Create: `fish-tank/src/pages/HomePage.tsx`

- [ ] **Step 1: Create HomePage.tsx**

```tsx
// fish-tank/src/pages/HomePage.tsx
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';

function generateRoomId(): string {
  const chars = 'abcdefghijklmnopqrstuvwxyz0123456789';
  return Array.from({ length: 6 }, () => chars[Math.floor(Math.random() * chars.length)]).join('');
}

export const HomePage = () => {
  const navigate = useNavigate();
  const [joinInput, setJoinInput] = useState('');
  const [error, setError] = useState('');

  const handleCreate = () => {
    const roomId = generateRoomId();
    navigate(`/tank/${roomId}/join`);
  };

  const handleJoin = () => {
    const raw = joinInput.trim();
    // Accept full URL or just the roomId
    const match = raw.match(/([a-z0-9]{4,12})(?:\/join)?$/);
    if (!match) { setError('Invalid room link'); return; }
    navigate(`/tank/${match[1]}/join`);
  };

  return (
    <div className="flex h-screen w-screen flex-col items-center justify-center bg-[#0a3d62] text-white gap-6">
      <div className="text-center">
        <div className="text-6xl mb-2">🐟</div>
        <h1 className="text-3xl font-bold">FishBowl</h1>
        <p className="text-white/60 text-sm mt-1">Multiplayer fish tank</p>
      </div>

      <button
        onClick={handleCreate}
        className="rounded-lg bg-blue-500 px-8 py-3 text-lg font-semibold hover:bg-blue-400 transition-colors"
      >
        Create New Tank
      </button>

      <div className="flex flex-col items-center gap-2 w-72">
        <div className="text-white/40 text-sm">— or join existing —</div>
        <input
          type="text"
          placeholder="Paste room link or ID..."
          value={joinInput}
          onChange={(e) => { setJoinInput(e.target.value); setError(''); }}
          onKeyDown={(e) => e.key === 'Enter' && handleJoin()}
          className="w-full rounded-lg bg-white/10 px-4 py-2 text-sm placeholder-white/30 outline-none focus:bg-white/20"
        />
        {error && <div className="text-red-400 text-xs">{error}</div>}
        <button
          onClick={handleJoin}
          className="w-full rounded-lg bg-green-600 px-4 py-2 text-sm font-semibold hover:bg-green-500 transition-colors"
        >
          Join Tank
        </button>
      </div>
    </div>
  );
};
```

- [ ] **Step 2: Commit**

```bash
command git add fish-tank/src/pages/HomePage.tsx
command git commit -m "feat: add HomePage for creating/joining tanks"
```

---

## Task 9: JoinPage

**Files:**
- Create: `fish-tank/src/pages/JoinPage.tsx`

- [ ] **Step 1: Create JoinPage.tsx**

```tsx
// fish-tank/src/pages/JoinPage.tsx
import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import type { LocalPlayer } from '../types/multiplayer';

const PALETTE = ['#ff6b6b', '#4ecdc4', '#f7c948', '#a87cff', '#7effa0', '#ff9f43'];

function generatePlayerId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

export const JoinPage = () => {
  const { roomId } = useParams<{ roomId: string }>();
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [color, setColor] = useState(PALETTE[0]);
  const [error, setError] = useState('');

  const handleDive = () => {
    if (!name.trim()) { setError('Enter a name'); return; }
    const player: LocalPlayer = { id: generatePlayerId(), name: name.trim(), color };
    navigate(`/tank/${roomId}`, { state: { player } });
  };

  return (
    <div className="flex h-screen w-screen flex-col items-center justify-center bg-[#0a3d62] text-white gap-5">
      <div className="text-center">
        <div className="text-4xl mb-1">🐟</div>
        <p className="text-white/50 text-xs font-mono">Room: {roomId}</p>
      </div>

      <div className="flex flex-col gap-4 w-64">
        <div>
          <label className="text-xs text-white/60 uppercase tracking-wider">Your fish name</label>
          <input
            type="text"
            value={name}
            maxLength={20}
            onChange={(e) => { setName(e.target.value); setError(''); }}
            onKeyDown={(e) => e.key === 'Enter' && handleDive()}
            autoFocus
            placeholder="Enter name..."
            className="mt-1 w-full rounded-lg bg-white/10 px-4 py-2 placeholder-white/30 outline-none focus:bg-white/20"
          />
          {error && <div className="text-red-400 text-xs mt-1">{error}</div>}
        </div>

        <div>
          <label className="text-xs text-white/60 uppercase tracking-wider">Fish color</label>
          <div className="mt-2 flex gap-3">
            {PALETTE.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setColor(c)}
                className="w-8 h-8 rounded-full transition-transform"
                style={{
                  background: c,
                  border: color === c ? '2px solid white' : '2px solid transparent',
                  transform: color === c ? 'scale(1.2)' : 'scale(1)',
                }}
              />
            ))}
          </div>
        </div>

        <button
          onClick={handleDive}
          className="rounded-lg bg-yellow-500 px-4 py-3 font-semibold text-black hover:bg-yellow-400 transition-colors"
        >
          Dive In 🐟
        </button>
      </div>
    </div>
  );
};
```

- [ ] **Step 2: Commit**

```bash
command git add fish-tank/src/pages/JoinPage.tsx
command git commit -m "feat: add JoinPage for name and color selection"
```

---

## Task 10: App routing + Vite proxy

**Files:**
- Modify: `fish-tank/src/App.tsx`
- Modify: `fish-tank/vite.config.ts`

- [ ] **Step 1: Update App.tsx**

```tsx
// fish-tank/src/App.tsx
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { TankPage } from './pages/TankPage';
import { ConfigPage } from './pages/ConfigPage';
import { HomePage } from './pages/HomePage';
import { JoinPage } from './pages/JoinPage';

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/tank/:roomId/join" element={<JoinPage />} />
        <Route path="/tank/:roomId" element={<TankPage />} />
        <Route path="/config" element={<ConfigPage />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
```

- [ ] **Step 2: Update vite.config.ts**

```typescript
// fish-tank/vite.config.ts
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    proxy: {
      '/socket.io': {
        target: 'http://localhost:3001',
        ws: true,
      },
    },
  },
});
```

- [ ] **Step 3: Commit**

```bash
command git add fish-tank/src/App.tsx fish-tank/vite.config.ts
command git commit -m "feat: add multiplayer routes and Socket.io Vite proxy"
```

---

## Task 11: FishTank multiplayer integration

This is the largest task. It wires socket events into the existing physics loop.

**Files:**
- Modify: `fish-tank/src/components/tank/FishTank.tsx`

- [ ] **Step 1: Add new imports and generateId helper to FishTank.tsx**

At the top of `FishTank.tsx`, add these imports after the existing ones:

```typescript
import { useMultiplayer } from '../../hooks/useMultiplayer';
import { scaleForLevel, growLevel, shrinkLevel, DEFAULT_SIZE_LEVEL } from '../../utils/sizeLevels';
import type { LocalPlayer, RemotePlayer, FoodDropData, FoodEatenData, FishPositionData, FishDiedData } from '../../types/multiplayer';
```

After the existing `const genId = () => ...` line near the top of the file, add:

```typescript
const generateId = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`;
```

- [ ] **Step 2: Update FishTank props interface**

Add a props interface just before the `FishTank` component definition:

```typescript
interface FishTankProps {
  localPlayer?: LocalPlayer;
  roomId?: string;
}
```

Change the component signature from:
```typescript
export const FishTank = () => {
```
to:
```typescript
export const FishTank = ({ localPlayer, roomId }: FishTankProps) => {
```

- [ ] **Step 3: Add multiplayer refs inside FishTank**

After the existing `foodCounterRef` declaration, add:

```typescript
  const localPlayerRef = useRef<LocalPlayer | undefined>(localPlayer);
  localPlayerRef.current = localPlayer;
  const positionIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
```

- [ ] **Step 4: Add spawnRemoteFish helper**

After the `spawnFish` function (before `export const FishTank`), add:

```typescript
const spawnRemoteFish = (
  world: Matter.World,
  player: RemotePlayer,
  width: number,
  height: number
): FishEntity => {
  const x = randomBetween(60, width - 60);
  const y = randomBetween(60, height - 60);
  // Sensor body — physics won't move it; we set position manually from socket
  const body = Matter.Bodies.circle(x, y, 10, {
    label: 'fish',
    isSensor: true,
    isStatic: false,
    frictionAir: 0,
    density: 0.001,
  });
  Matter.World.add(world, body);
  const scale = levelToScale(DEFAULT_SIZE_LEVEL);
  return {
    id: `player-${player.playerId}`,
    body,
    state: 'swim',
    frameIndex: 0,
    frameTimer: 0,
    facing: 'right',
    targetPoint: null,
    scale,
    speed: 1,
    isDying: false,
    idleTimer: 0,
    idleTimeout: 0,
    eatCount: 0,
    creatureType: 'gold',
    playerId: player.playerId,
    playerName: player.name,
    playerColor: player.color,
    isLocal: false,
    sizeLevel: DEFAULT_SIZE_LEVEL,
  };
};
```

- [ ] **Step 5: Wire useMultiplayer hook inside FishTank**

After the `configRef` declaration inside `FishTank`, add the multiplayer hook:

```typescript
  const { isConnected, emitPosition, emitFoodDrop, emitFoodEaten, emitFishDied } = useMultiplayer({
    roomId: roomId ?? null,
    localPlayer: localPlayer ?? null,
    onRoomState: (players) => {
      const world = worldRef.current;
      if (!world) return;
      const { width, height } = sizeRef.current;
      const newFish = players.map((p) => spawnRemoteFish(world, p, width, height));
      fishesRef.current = [...fishesRef.current, ...newFish];
      setFishIds(fishesRef.current.map((f) => f.id));
    },
    onPlayerJoin: (player) => {
      const world = worldRef.current;
      if (!world) return;
      const { width, height } = sizeRef.current;
      const fish = spawnRemoteFish(world, player, width, height);
      fishesRef.current = [...fishesRef.current, fish];
      setFishIds(fishesRef.current.map((f) => f.id));
    },
    onPlayerLeave: (playerId) => {
      const world = worldRef.current;
      const fish = fishesRef.current.find((f) => f.playerId === playerId);
      if (fish && world) Matter.World.remove(world, fish.body);
      fishesRef.current = fishesRef.current.filter((f) => f.playerId !== playerId);
      setFishIds(fishesRef.current.map((f) => f.id));
    },
    onFoodDrop: (data: FoodDropData) => {
      // Skip own food — already spawned optimistically on click
      if (data.ownerId === localPlayer?.id) return;
      const world = worldRef.current;
      const el = containerRef.current;
      if (!world || !el) return;
      spawnFoodPellet(world, el, data.foodId, data.x, data.y, data.ownerColor, data.ownerId);
    },
    onFoodEaten: (data: FoodEatenData) => {
      // Remove the food pellet from physics and DOM
      const world = worldRef.current;
      if (!world) return;
      const entry = foodRef.current.get(data.foodId);
      if (entry) {
        entry.el.remove();
        Matter.World.remove(world, entry.body);
        foodRef.current.delete(data.foodId);
      }
      // Update eater size (skip if it's the local player — already updated in collision handler)
      if (data.eaterId === localPlayer?.id) return;
      const eater = fishesRef.current.find((f) => f.playerId === data.eaterId);
      if (!eater || eater.sizeLevel === undefined) return;
      const isOwnFood = data.ownerId === data.eaterId;
      applyFishSizeChange(eater, isOwnFood, data.eaterId);
    },
    onFishPosition: (data: FishPositionData) => {
      const fish = fishesRef.current.find((f) => f.playerId === data.playerId);
      if (!fish) return;
      Matter.Body.setPosition(fish.body, { x: data.x, y: data.y });
      fish.facing = data.flipX ? 'left' : 'right';
      if (fish.state !== 'die') fish.state = data.state as typeof fish.state;
    },
    onFishDied: (data: FishDiedData) => {
      const fish = fishesRef.current.find((f) => f.playerId === data.playerId);
      if (fish && !fish.isDying) {
        fish.state = 'die';
        fish.isDying = true;
        fish.frameIndex = 0;
        fish.frameTimer = 0;
        (fish.body as Matter.Body & { isSensor: boolean }).isSensor = true;
      }
    },
  });
```

- [ ] **Step 6: Add applyFishSizeChange and spawnFoodPellet helpers inside FishTank**

Add these two helper functions inside the `FishTank` component body (use `useCallback`), right after `removeFood`:

```typescript
  const spawnFoodPellet = useCallback((
    world: Matter.World,
    container: HTMLDivElement,
    foodId: string,
    x: number,
    y: number,
    color: string,
    ownerId: string
  ) => {
    const body = Matter.Bodies.circle(x, y, 5, {
      label: 'food',
      restitution: 0,
      frictionAir: 0.01,
      density: 0.002,
    });
    Matter.World.add(world, body);
    const div = document.createElement('div');
    div.style.cssText = `position:absolute;width:10px;height:10px;border-radius:50%;background:${color};transform:translate(-50%,-50%);pointer-events:none;`;
    container.appendChild(div);
    foodRef.current.set(foodId, { id: foodId, body, el: div, ownerId, ownerColor: color });
  }, []);

  const applyFishSizeChange = useCallback((fish: FishEntity, isOwnFood: boolean, eaterId: string) => {
    const currentLevel = fish.sizeLevel ?? DEFAULT_SIZE_LEVEL;
    if (isOwnFood) {
      fish.eatCount++;
      if (fish.eatCount % Math.max(1, configRef.current.eatToGrow) !== 0) return;
      const newLevel = growLevel(currentLevel);
      if (newLevel === currentLevel) return;
      fish.sizeLevel = newLevel;
      const newScale = scaleForLevel(newLevel);
      const factor = newScale / fish.scale;
      Matter.Body.scale(fish.body, factor, factor);
      fish.scale = newScale;
    } else {
      const newLevel = shrinkLevel(currentLevel);
      if (newLevel <= 0) {
        // Die
        if (!fish.isDying) {
          fish.state = 'die';
          fish.isDying = true;
          fish.frameIndex = 0;
          fish.frameTimer = 0;
          (fish.body as Matter.Body & { isSensor: boolean }).isSensor = true;
          Matter.Body.setVelocity(fish.body, { x: fish.body.velocity.x * 0.3, y: -1 });
          emitFishDied(eaterId);
        }
      } else {
        fish.sizeLevel = newLevel;
        const newScale = scaleForLevel(newLevel);
        const factor = newScale / fish.scale;
        Matter.Body.scale(fish.body, factor, factor);
        fish.scale = newScale;
      }
    }
  }, [emitFishDied]);
```

- [ ] **Step 7: Update handleTankClick to use foodId and emit**

Replace the existing `handleTankClick` with:

```typescript
  const handleTankClick = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    const engine = engineRef.current;
    const world = worldRef.current;
    const el = containerRef.current;
    if (!engine || !world || !el) return;

    const rect = el.getBoundingClientRect();
    const cx = e.clientX - rect.left;
    const cy = e.clientY - rect.top;
    const count = configRef.current.foodPerClick;
    const lp = localPlayerRef.current;
    const ownerColor = lp?.color ?? '#c8853a';
    const ownerId = lp?.id ?? 'local';

    for (let i = 0; i < count; i++) {
      const x = cx + (Math.random() * 30 - 15);
      const y = cy + (Math.random() * 30 - 15);
      const foodId = generateId();
      spawnFoodPellet(world, el, foodId, x, y, ownerColor, ownerId);
      if (lp && roomId) {
        emitFoodDrop(foodId, x, y, ownerColor);
      }
    }
  }, [spawnFoodPellet, emitFoodDrop, roomId]);
```

- [ ] **Step 8: Update collision handler to use food ownership**

In the `useEffect` for init, replace the `collisionStart` handler block:

```typescript
    Matter.Events.on(engine, 'collisionStart', (event) => {
      for (const pair of event.pairs) {
        const { bodyA, bodyB } = pair;
        const foodBody = bodyA.label === 'food' ? bodyA : bodyB.label === 'food' ? bodyB : null;
        if (!foodBody) continue;
        const other = foodBody === bodyA ? bodyB : bodyA;
        if (other.label === 'fish') {
          const fish = fishesRef.current.find((f) => f.body === other);
          if (!fish || fish.isDying) continue;
          // Only the local player's fish or single-player fish handles eating
          if (fish.isLocal === false) continue;

          // Find the food entry to get ownership info
          let foodId: string | null = null;
          let foodOwnerId: string | undefined;
          for (const [fid, food] of foodRef.current) {
            if (food.body === foodBody) { foodId = fid; foodOwnerId = food.ownerId; break; }
          }
          if (!foodId) continue;

          // Remove food locally
          const foodEntry = foodRef.current.get(foodId)!;
          foodEntry.el.remove();
          Matter.World.remove(worldRef.current!, foodBody);
          foodRef.current.delete(foodId);

          const lp = localPlayerRef.current;
          const isOwnFood = !foodOwnerId || !lp || foodOwnerId === lp.id;
          applyFishSizeChange(fish, isOwnFood, fish.playerId ?? fish.id);

          // Notify all clients
          if (lp && roomId) {
            emitFoodEaten(foodId, fish.playerId ?? fish.id, foodOwnerId ?? lp.id);
          }
        } else if (other.label === 'ground') {
          // Remove food that hit the ground
          for (const [fid, food] of foodRef.current) {
            if (food.body === foodBody) {
              food.el.remove();
              Matter.World.remove(worldRef.current!, foodBody);
              foodRef.current.delete(fid);
              break;
            }
          }
        }
      }
    });
```

- [ ] **Step 9: Update init useEffect to spawn local player fish in multiplayer mode**

After the existing AI fish spawn block in the init `useEffect`, add:

```typescript
    // In multiplayer: spawn local player fish
    if (localPlayer) {
      const scale = scaleForLevel(DEFAULT_SIZE_LEVEL);
      const lx = randomBetween(60, width - 60);
      const ly = randomBetween(60, height - 60);
      const body = createFishBody(lx, ly, scale, 'gold');
      Matter.World.add(world, body);
      const localFish: FishEntity = {
        id: `player-${localPlayer.id}`,
        body,
        state: 'idle',
        frameIndex: 0,
        frameTimer: 0,
        facing: 'right',
        targetPoint: null,
        scale,
        speed: randomBetween(0.8, 1.4),
        isDying: false,
        idleTimer: randomBetween(0, IDLE_TO_SWIM_MIN_MS),
        idleTimeout: randomBetween(IDLE_TO_SWIM_MIN_MS, IDLE_TO_SWIM_MAX_MS),
        eatCount: 0,
        creatureType: 'gold',
        playerId: localPlayer.id,
        playerName: localPlayer.name,
        playerColor: localPlayer.color,
        isLocal: true,
        sizeLevel: DEFAULT_SIZE_LEVEL,
      };
      fishesRef.current = [...fishesRef.current, localFish];
      setFishIds(fishesRef.current.map((f) => f.id));
    }
```

- [ ] **Step 10: Add position broadcast interval**

In the init `useEffect`, after the local fish spawn block, add:

```typescript
    // Broadcast local fish position every 100ms
    if (localPlayer) {
      positionIntervalRef.current = setInterval(() => {
        const lf = fishesRef.current.find((f) => f.playerId === localPlayer.id);
        if (!lf) return;
        emitPosition(lf.body.position.x, lf.body.position.y, lf.facing === 'left', lf.state);
      }, 100);
    }
```

And in the cleanup return of the same `useEffect`, add:

```typescript
      if (positionIntervalRef.current) clearInterval(positionIntervalRef.current);
```

- [ ] **Step 11: Skip AI for remote fish in game loop**

In the game loop `useEffect`, inside the `for (const fish of fishes)` loop, add a guard at the top:

```typescript
        // Remote fish: no AI, no forces — positioned by socket
        if (fish.isLocal === false) {
          // Still advance animation frames
          fish.frameTimer += deltaMs;
          const dur = FRAME_DURATIONS[fish.state];
          if (fish.frameTimer >= dur) {
            fish.frameTimer = 0;
            fish.frameIndex = (fish.frameIndex + 1) % getFrameCount(fish.creatureType, fish.state);
          }
          continue;
        }
```

Place this block right at the start of the loop body, before the existing `if (fish.isDying)` check.

- [ ] **Step 12: Remove old food spawning from handleTankClick**

The original `handleTankClick` used `food-${foodCounterRef.current++}` as the food ID. This is now replaced by Step 7. Also remove the `foodCounterRef` declaration since `generateId()` replaces it:

Find and delete this line near the top of `FishTank`:
```typescript
  const foodCounterRef = useRef(0);
```

- [ ] **Step 13: Handle local player fish respawn after death**

In the game loop `useEffect`, find the `toRemove` handling block. After `Matter.World.remove(world, f.body)`, add a check for player fish respawn:

```typescript
        fishesRef.current = fishes.filter((f) => {
          if (toRemove.includes(f.id)) {
            Matter.World.remove(world, f.body);
            // Respawn local player fish after 3 seconds
            if (f.isLocal && f.playerId && localPlayer) {
              setTimeout(() => {
                const w = worldRef.current;
                const { width, height } = sizeRef.current;
                if (!w) return;
                const scale = scaleForLevel(DEFAULT_SIZE_LEVEL);
                const nx = randomBetween(60, width - 60);
                const ny = randomBetween(60, height - 60);
                const body = createFishBody(nx, ny, scale, 'gold');
                Matter.World.add(w, body);
                const respawnedFish: FishEntity = {
                  id: `player-${localPlayer.id}`,
                  body,
                  state: 'idle',
                  frameIndex: 0,
                  frameTimer: 0,
                  facing: 'right',
                  targetPoint: null,
                  scale,
                  speed: randomBetween(0.8, 1.4),
                  isDying: false,
                  idleTimer: 0,
                  idleTimeout: randomBetween(IDLE_TO_SWIM_MIN_MS, IDLE_TO_SWIM_MAX_MS),
                  eatCount: 0,
                  creatureType: 'gold',
                  playerId: localPlayer.id,
                  playerName: localPlayer.name,
                  playerColor: localPlayer.color,
                  isLocal: true,
                  sizeLevel: DEFAULT_SIZE_LEVEL,
                };
                fishesRef.current = [...fishesRef.current, respawnedFish];
                setFishIds(fishesRef.current.map((fn) => fn.id));
              }, 3000);
            }
            return false;
          }
          return true;
        });
```

Replace the existing `updated = fishes.filter(...)` block with this version. Keep the existing `autoRespawn` block below it for config-based AI fish — add a guard so it only spawns for non-player fish:

```typescript
        if (cfg.autoRespawn) {
          const aliveGold = fishesRef.current.filter((f) => !f.isDying && f.creatureType === 'gold' && !f.playerId).length;
          const aliveWhale = fishesRef.current.filter((f) => !f.isDying && f.creatureType === 'whale' && !f.playerId).length;
          // ... (rest unchanged, but only spawns non-player fish because playerId is undefined)
        }
```

- [ ] **Step 14: Commit**

```bash
command git add fish-tank/src/components/tank/FishTank.tsx
command git commit -m "feat: wire multiplayer into FishTank — food ownership, remote fish, socket events, player respawn"
```

---

## Task 12: TankPage — room wiring and share link

**Files:**
- Modify: `fish-tank/src/pages/TankPage.tsx`

- [ ] **Step 1: Update TankPage.tsx**

```tsx
// fish-tank/src/pages/TankPage.tsx
import { useEffect, useState } from 'react';
import { useParams, useLocation, useNavigate } from 'react-router-dom';
import { FishTank } from '../components/tank/FishTank';
import { preloadSprites } from '../utils/spriteLoader';
import type { LocalPlayer } from '../types/multiplayer';

export const TankPage = () => {
  const [ready, setReady] = useState(false);
  const { roomId } = useParams<{ roomId: string }>();
  const location = useLocation();
  const navigate = useNavigate();
  const player = (location.state as { player?: LocalPlayer } | null)?.player;

  useEffect(() => {
    // If roomId provided but no player info, redirect to join
    if (roomId && !player) {
      navigate(`/tank/${roomId}/join`, { replace: true });
      return;
    }
    preloadSprites().then(() => setReady(true));
  }, [roomId, player, navigate]);

  const tankUrl = roomId ? `${window.location.origin}/tank/${roomId}` : null;

  if (!ready) {
    return (
      <div className="flex h-screen w-screen items-center justify-center bg-[#0a3d62] text-white">
        Loading...
      </div>
    );
  }

  return (
    <div className="relative h-screen w-screen">
      <FishTank localPlayer={player} roomId={roomId} />
      {tankUrl && (
        <div className="absolute bottom-4 left-4 flex items-center gap-2 rounded-lg bg-black/40 px-3 py-2 text-xs text-white/70 backdrop-blur-sm">
          <span className="font-mono">{tankUrl}</span>
          <button
            onClick={() => navigator.clipboard.writeText(tankUrl)}
            className="rounded bg-white/20 px-2 py-1 hover:bg-white/30 transition-colors"
          >
            Copy
          </button>
        </div>
      )}
    </div>
  );
};
```

- [ ] **Step 2: Commit**

```bash
command git add fish-tank/src/pages/TankPage.tsx
command git commit -m "feat: TankPage wires room/player state to FishTank, shows share link"
```

---

## Task 13: End-to-end verification

- [ ] **Step 1: Start the server**

```bash
cd server && npm run dev
```

Expected: `Server on port 3001`

- [ ] **Step 2: Start the Vite dev server**

In a second terminal:
```bash
cd fish-tank && npm run dev
```

Expected: `Local: http://localhost:5173/`

- [ ] **Step 3: Create a tank (Tab A)**

Open `http://localhost:5173/` in Tab A. Click **Create New Tank**. Enter name "Alice", pick red. Click **Dive In**. Expected: Full-screen tank with Alice's fish visible, name label "Alice" below it. Share URL shown at bottom-left.

- [ ] **Step 4: Join the tank (Tab B)**

Copy the share URL from Tab A. Open it in Tab B. Enter name "Bob", pick blue. Click **Dive In**. Expected: Tab A shows two fish (Alice red, Bob blue). Tab B shows two fish (Bob blue, Alice red).

- [ ] **Step 5: Drop food (Tab A)**

Click anywhere in Tab A. Expected: Red food pellets appear in both Tab A and Tab B.

- [ ] **Step 6: Steer Bob to eat Alice's red food (Tab B)**

Tab B: click near a red pellet to guide Bob toward it. Expected: Bob shrinks in both tabs when he eats a red pellet.

- [ ] **Step 7: Alice eats her own food**

Tab A: drop food and let Alice eat 5 pellets (eatToGrow default). Expected: Alice grows one size level in both tabs.

- [ ] **Step 8: Shrink Bob to death**

Shrink Bob to level 1, then let him eat one more enemy pellet. Expected: die animation plays, Bob respawns at default size after 3 seconds in both tabs.

- [ ] **Step 9: Disconnect test**

Close Tab B. Expected: Bob's fish disappears from Tab A within a few seconds.

- [ ] **Step 10: Single-player regression**

Navigate to `http://localhost:5173/config` in a new tab. Verify config page still works. Navigate to `http://localhost:5173/` — home page shows. The old `/` route now redirects to HomePage; single-player access goes through create → join flow.
