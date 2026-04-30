import { useEffect, useRef, useCallback, useState } from 'react';
import Matter from 'matter-js';
import { Fish, type FishDomRefs } from './Fish';
import { Bubbles } from './Bubbles';
import { useConfigStore } from '../../store/configStore';
import { createTankEngine } from '../../physics/engine';
import { createFishBody } from '../../physics/fishBody';
import { applySwimForce, applyDieForce } from '../../physics/forces';
import { updateFishAI } from '../../hooks/useFishAI';
import { randomBetween } from '../../utils/random';
import { IDLE_TO_SWIM_MAX_MS, IDLE_TO_SWIM_MIN_MS, CREATURE_SIZES } from '../../utils/constants';
import { getFrameCount, getSpriteImage } from '../../utils/spriteLoader';
import { FRAME_DURATIONS } from '../../types/animation';
import type { FishEntity, CreatureType } from '../../types/fish';
import type { FoodEntity } from '../../types/food';

let _idCounter = 0;
const genId = () => `fish-${_idCounter++}`;

const spawnFish = (
  world: Matter.World,
  width: number,
  height: number,
  scale: number,
  creatureType: CreatureType
): FishEntity => {
  const x = randomBetween(60, width - 60);
  const y = randomBetween(60, height - 60);
  const body = createFishBody(x, y, scale, creatureType);
  Matter.World.add(world, body);
  return {
    id: genId(),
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
    creatureType,
  };
};

export const FishTank = () => {
  const containerRef = useRef<HTMLDivElement>(null);
  const engineRef = useRef<Matter.Engine | null>(null);
  const worldRef = useRef<Matter.World | null>(null);
  const rafRef = useRef<number>(0);
  const lastTimeRef = useRef<number>(0);
  const sizeRef = useRef({ width: 0, height: 0 });
  const fishesRef = useRef<FishEntity[]>([]);
  // DOM refs for direct style updates — bypasses React re-render per frame
  const domRefs = useRef<Map<string, FishDomRefs>>(new Map());
  const foodRef = useRef<Map<string, FoodEntity>>(new Map());
  const foodCounterRef = useRef(0);

  // React state only for structural changes (add/remove fish)
  const [fishIds, setFishIds] = useState<string[]>([]);

  const { config } = useConfigStore();
  const configRef = useRef(config);
  configRef.current = config;

  const handleRef = useCallback((id: string, refs: FishDomRefs | null) => {
    if (refs) {
      domRefs.current.set(id, refs);
    } else {
      domRefs.current.delete(id);
    }
  }, []);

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

  const killFish = useCallback((id: string) => {
    const fish = fishesRef.current.find((f) => f.id === id);
    if (!fish || fish.isDying) return;
    fish.state = 'die';
    fish.isDying = true;
    fish.frameIndex = 0;
    fish.frameTimer = 0;
    (fish.body as Matter.Body & { isSensor: boolean }).isSensor = true;
    Matter.Body.setVelocity(fish.body, { x: fish.body.velocity.x * 0.3, y: -1 });
  }, []);

  const removeFood = useCallback((body: Matter.Body) => {
    const world = worldRef.current;
    if (!world) return;
    for (const [id, food] of foodRef.current) {
      if (food.body === body) {
        food.el.remove();
        Matter.World.remove(world, body);
        foodRef.current.delete(id);
        break;
      }
    }
  }, []);

  // Init
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const { offsetWidth: width, offsetHeight: height } = el;
    sizeRef.current = { width, height };

    const { engine, world } = createTankEngine(width, height);
    engineRef.current = engine;
    worldRef.current = world;

    const cfg = configRef.current;
    const goldFish = Array.from({ length: cfg.goldFishCount }, () =>
      spawnFish(world, width, height, cfg.spriteScale, 'gold')
    );
    const whales = Array.from({ length: cfg.whaleCount }, () =>
      spawnFish(world, width, height, cfg.spriteScale, 'whale')
    );
    const initialFishes = [...goldFish, ...whales];
    fishesRef.current = initialFishes;
    setFishIds(initialFishes.map((f) => f.id));

    Matter.Events.on(engine, 'collisionStart', (event) => {
      for (const pair of event.pairs) {
        const { bodyA, bodyB } = pair;
        const foodBody = bodyA.label === 'food' ? bodyA : bodyB.label === 'food' ? bodyB : null;
        if (!foodBody) continue;
        const other = foodBody === bodyA ? bodyB : bodyA;
        if (other.label === 'fish') {
          removeFood(foodBody);
          const fish = fishesRef.current.find((f) => f.body === other);
          if (fish) {
            fish.eatCount++;
            if (fish.eatCount % Math.max(1, configRef.current.eatToGrow) === 0) {
              const growFactor = (fish.scale + 0.2) / fish.scale;
              Matter.Body.scale(fish.body, growFactor, growFactor);
              fish.scale += 0.2;
            }
          }
        } else if (other.label === 'ground') {
          removeFood(foodBody);
        }
      }
    });

    return () => {
      cancelAnimationFrame(rafRef.current);
      Matter.Events.off(engine, 'collisionStart');
      for (const food of foodRef.current.values()) food.el.remove();
      foodRef.current.clear();
      Matter.Engine.clear(engine);
      Matter.World.clear(world, false);
    };
  }, [removeFood]);

  // Sync gold fish count from config
  useEffect(() => {
    const world = worldRef.current;
    if (!world) return;
    const { width, height } = sizeRef.current;
    const current = fishesRef.current.filter((f) => !f.isDying && f.creatureType === 'gold');
    const diff = config.goldFishCount - current.length;

    if (diff > 0) {
      const newFish = Array.from({ length: diff }, () =>
        spawnFish(world, width, height, config.spriteScale, 'gold')
      );
      fishesRef.current = [...fishesRef.current, ...newFish];
      setFishIds(fishesRef.current.map((f) => f.id));
    } else if (diff < 0) {
      const toRemove = current.slice(0, -diff);
      toRemove.forEach((f) => Matter.World.remove(world, f.body));
      const removeIds = new Set(toRemove.map((f) => f.id));
      fishesRef.current = fishesRef.current.filter((f) => !removeIds.has(f.id));
      setFishIds(fishesRef.current.map((f) => f.id));
    }
  }, [config.goldFishCount]);

  // Sync whale count from config
  useEffect(() => {
    const world = worldRef.current;
    if (!world) return;
    const { width, height } = sizeRef.current;
    const current = fishesRef.current.filter((f) => !f.isDying && f.creatureType === 'whale');
    const diff = config.whaleCount - current.length;

    if (diff > 0) {
      const newWhales = Array.from({ length: diff }, () =>
        spawnFish(world, width, height, config.spriteScale, 'whale')
      );
      fishesRef.current = [...fishesRef.current, ...newWhales];
      setFishIds(fishesRef.current.map((f) => f.id));
    } else if (diff < 0) {
      const toRemove = current.slice(0, -diff);
      toRemove.forEach((f) => Matter.World.remove(world, f.body));
      const removeIds = new Set(toRemove.map((f) => f.id));
      fishesRef.current = fishesRef.current.filter((f) => !removeIds.has(f.id));
      setFishIds(fishesRef.current.map((f) => f.id));
    }
  }, [config.whaleCount]);

  // Game loop — writes directly to DOM, never calls setState
  useEffect(() => {
    const loop = (time: number) => {
      const deltaMs = lastTimeRef.current ? Math.min(time - lastTimeRef.current, 50) : 16;
      lastTimeRef.current = time;

      const engine = engineRef.current;
      if (!engine) {
        rafRef.current = requestAnimationFrame(loop);
        return;
      }

      Matter.Engine.update(engine, deltaMs);

      const cfg = configRef.current;
      const { width, height } = sizeRef.current;
      const fishes = fishesRef.current;
      const toRemove: string[] = [];

      // Collect food positions once per frame for AI
      const foodPositions = Array.from(foodRef.current.values()).map((f) => f.body.position);

      for (const fish of fishes) {
        if (fish.isDying) {
          applyDieForce(fish);
        } else {
          updateFishAI(fish, deltaMs, cfg, width, height, foodPositions);
          applySwimForce(fish, cfg);
        }

        // Advance animation frame
        fish.frameTimer += deltaMs;
        const dur = FRAME_DURATIONS[fish.state];
        if (fish.frameTimer >= dur) {
          fish.frameTimer = 0;
          fish.frameIndex++;
          const total = getFrameCount(fish.creatureType, fish.state);
          if (fish.frameIndex >= total) {
            if (fish.state === 'die') {
              fish.frameIndex = total - 1;
              toRemove.push(fish.id);
            } else {
              fish.frameIndex = 0;
            }
          }
        }

        // Direct DOM update — no React re-render
        const refs = domRefs.current.get(fish.id);
        const isHidden =
          (fish.creatureType === 'gold' && !cfg.showGoldFish) ||
          (fish.creatureType === 'whale' && !cfg.showWhale);
        if (refs) {
          refs.button.style.visibility = isHidden ? 'hidden' : 'visible';
          if (isHidden) continue;
          const sizes = CREATURE_SIZES[fish.creatureType];
          const w = sizes.w * 2 * fish.scale;
          const h = sizes.h * 2 * fish.scale;
          const { x, y } = fish.body.position;
          refs.button.style.left = `${x - w / 2}px`;
          refs.button.style.top = `${y - h / 2}px`;
          refs.button.style.width = `${w}px`;
          refs.button.style.height = `${h}px`;
          refs.button.style.transform = `scaleX(${fish.facing === 'left' ? -1 : 1})`;
          refs.button.style.opacity = fish.isDying ? '0.7' : '1';
          if (refs.canvas.width !== w) refs.canvas.width = w;
          if (refs.canvas.height !== h) refs.canvas.height = h;
          // Draw sprite to canvas synchronously from memory — zero flicker
          const spriteImg = getSpriteImage(fish.creatureType, fish.state, fish.frameIndex);
          if (spriteImg) {
            const ctx = refs.canvas.getContext('2d');
            if (ctx) {
              ctx.clearRect(0, 0, w, h);
              ctx.drawImage(spriteImg, 0, 0, w, h);
            }
          }
        }
      }

      // Update food pellet DOM positions
      for (const food of foodRef.current.values()) {
        food.el.style.left = `${food.body.position.x}px`;
        food.el.style.top = `${food.body.position.y}px`;
      }

      if (toRemove.length > 0) {
        const world = worldRef.current!;
        let updated = fishes.filter((f) => {
          if (toRemove.includes(f.id)) {
            Matter.World.remove(world, f.body);
            return false;
          }
          return true;
        });

        if (cfg.autoRespawn) {
          const aliveGold = updated.filter((f) => !f.isDying && f.creatureType === 'gold').length;
          const aliveWhale = updated.filter((f) => !f.isDying && f.creatureType === 'whale').length;
          const neededGold = cfg.goldFishCount - aliveGold;
          const neededWhale = cfg.whaleCount - aliveWhale;
          const spawnedGold = neededGold > 0
            ? Array.from({ length: neededGold }, () => spawnFish(world, width, height, cfg.spriteScale, 'gold'))
            : [];
          const spawnedWhale = neededWhale > 0
            ? Array.from({ length: neededWhale }, () => spawnFish(world, width, height, cfg.spriteScale, 'whale'))
            : [];
          updated = [...updated, ...spawnedGold, ...spawnedWhale];
        }

        fishesRef.current = updated;
        // setState only here — structural change
        setFishIds(updated.map((f) => f.id));
      }

      rafRef.current = requestAnimationFrame(loop);
    };

    rafRef.current = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafRef.current);
  }, []);

  const { width, height } = sizeRef.current;

  // Build a lookup for initial render values
  const fishMap = new Map(fishesRef.current.map((f) => [f.id, f]));

  return (
    <div
      ref={containerRef}
      className="relative h-screen w-screen overflow-hidden"
      onClick={handleTankClick}
      style={{
        background: config.tankColor,
        ...(config.bgImageUrl
          ? { backgroundImage: `url(${config.bgImageUrl})`, backgroundSize: 'cover', backgroundPosition: 'center' }
          : {}),
      }}
    >
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background: `linear-gradient(180deg, rgba(0,80,160,0.15) 0%, rgba(0,20,80,0.4) 100%)`,
          opacity: config.waterOpacity,
        }}
      />

      {config.showBubbles && (
        <Bubbles width={width || window.innerWidth} height={height || window.innerHeight} />
      )}

      {fishIds.map((id) => {
        const fish = fishMap.get(id);
        if (!fish) return null;
        return <Fish key={id} entity={fish} onKill={killFish} onRef={handleRef} />;
      })}

      <a
        href="/config"
        className="absolute right-4 top-4 rounded-lg bg-white/20 px-3 py-2 text-sm text-white backdrop-blur-sm hover:bg-white/30"
      >
        ⚙️ Config
      </a>

      <div className="absolute left-4 top-4 rounded-lg bg-black/30 px-3 py-1 text-sm text-white/80">
        🐟 {fishesRef.current.filter((f) => !f.isDying && f.creatureType === 'gold').length} / {config.goldFishCount}
        {' · '}
        🐳 {fishesRef.current.filter((f) => !f.isDying && f.creatureType === 'whale').length} / {config.whaleCount}
      </div>
    </div>
  );
};
