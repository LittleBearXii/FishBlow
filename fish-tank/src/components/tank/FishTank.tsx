import { useEffect, useRef, useCallback, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Matter from 'matter-js';
import { Fish, type FishDomRefs } from './Fish';
import { Bubbles } from './Bubbles';
import { ConfigModal } from '../config/ConfigModal';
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
import { useMultiplayer } from '../../hooks/useMultiplayer';
import { scaleForLevel, growLevel, shrinkLevel, DEFAULT_SIZE_LEVEL } from '../../utils/sizeLevels';
import type { LocalPlayer, RemotePlayer, FoodDropData, FoodEatenData, FishPositionData, FishDiedData } from '../../types/multiplayer';

const generateId = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`;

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
    id: generateId(),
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
    killCount: 0,
    creatureType,
  };
};

const spawnRemoteFish = (
  world: Matter.World,
  player: RemotePlayer,
  width: number,
  height: number,
  spriteScale: number
): FishEntity => {
  const x = randomBetween(60, width - 60);
  const y = randomBetween(60, height - 60);
  const body = Matter.Bodies.circle(x, y, 10, {
    label: 'fish',
    isSensor: true,
    isStatic: false,
    frictionAir: 0,
    density: 0.001,
  });
  Matter.World.add(world, body);
  const scale = spriteScale * scaleForLevel(DEFAULT_SIZE_LEVEL);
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
    killCount: 0,
    creatureType: 'gold',
    playerId: player.playerId,
    playerName: player.name,
    playerColor: player.color,
    isLocal: false,
    sizeLevel: DEFAULT_SIZE_LEVEL,
  };
};

interface FishTankProps {
  localPlayer?: LocalPlayer;
  roomId?: string;
}

export const FishTank = ({ localPlayer, roomId }: FishTankProps) => {
  const navigate = useNavigate();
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
  const foodCounterRef = useRef<HTMLDivElement>(null);
  const killMessagesRef = useRef<HTMLDivElement>(null);

  const localPlayerRef = useRef<LocalPlayer | undefined>(localPlayer);
  localPlayerRef.current = localPlayer;
  const positionIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // React state only for structural changes (add/remove fish)
  const [fishIds, setFishIds] = useState<string[]>([]);
  const [isConfigOpen, setIsConfigOpen] = useState(false);
  const [isCustomOpen, setIsCustomOpen] = useState(false);
  const [customName, setCustomName] = useState(localPlayer?.name || 'Player');
  const [customColor, setCustomColor] = useState(localPlayer?.color || '#c8853a');
  
  const [chatMessages, setChatMessages] = useState<Record<string, { message: string; timeoutId: any }>>({});
  const [chatHistory, setChatHistory] = useState<{ name: string; message: string; color: string }[]>([]);
  const [chatInput, setChatInput] = useState('');
  const [killUpdateVersion, setKillUpdateVersion] = useState(0);
  const chatScrollRef = useRef<HTMLDivElement>(null);

  const { config } = useConfigStore();
  const configRef = useRef(config);
  configRef.current = config;

  const showChatBubble = useCallback((playerId: string, message: string, name: string, color: string) => {
    // Add to history
    setChatHistory(prev => [...prev.slice(-49), { name, message, color }]);
    
    setChatMessages(prev => {
      if (prev[playerId]?.timeoutId) clearTimeout(prev[playerId].timeoutId);
      const timeoutId = setTimeout(() => {
        setChatMessages(current => {
          const next = { ...current };
          delete next[playerId];
          return next;
        });
      }, 5000);
      return { ...prev, [playerId]: { message, timeoutId } };
    });
  }, []);

  // Auto-scroll chat history
  useEffect(() => {
    if (chatScrollRef.current) {
      chatScrollRef.current.scrollTop = chatScrollRef.current.scrollHeight;
    }
  }, [chatHistory]);

  const handleChatSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim()) return;
    const lid = localPlayerRef.current?.id ?? 'local';
    showChatBubble(lid, chatInput, customName, customColor);
    if (roomId) emitChatMessage(chatInput);
    setChatInput('');
  };

  const handleConfigClick = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const pass = prompt('Enter password to open config:');
    if (pass === '113333555555') {
      setIsConfigOpen(true);
    } else if (pass !== null) {
      alert('Wrong password');
    }
  }, []);

  const handleCustomSave = useCallback(() => {
    // Update local fish entity in fishesRef
    const localId = localPlayerRef.current?.id ?? 'local';
    const localFish = fishesRef.current.find(f => f.playerId === localId || (localId === 'local' && f.isLocal));
    if (localFish) {
      localFish.playerName = customName;
      localFish.playerColor = customColor;
    }
    setIsCustomOpen(false);
  }, [customName, customColor]);

  const addKillMessage = useCallback((message: string) => {
    const container = killMessagesRef.current;
    if (!container) return;
    
    const div = document.createElement('div');
    // Use transition for smoother, faster feedback
    div.style.cssText = `
      margin-bottom: 0.5rem;
      border-radius: 0.25rem;
      background: rgba(0, 0, 0, 0.6);
      padding: 0.25rem 0.75rem;
      font-size: 0.75rem;
      color: white;
      box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.1);
      opacity: 0;
      transform: translateX(20px);
      transition: all 0.2s ease-out;
    `;
    div.innerText = message;
    container.appendChild(div);
    
    // Force reflow and show immediately
    requestAnimationFrame(() => {
      div.style.opacity = '1';
      div.style.transform = 'translateX(0)';
    });

    setTimeout(() => {
      div.style.opacity = '0';
      div.style.transform = 'translateX(20px)';
      setTimeout(() => div.remove(), 200);
    }, 3000);
  }, []);

  const handleRef = useCallback((id: string, refs: FishDomRefs | null) => {
    if (refs) {
      domRefs.current.set(id, refs);
    } else {
      domRefs.current.delete(id);
    }
  }, []);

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

  const { emitPosition, emitFoodDrop, emitFoodEaten, emitFishDied } = useMultiplayer({
    roomId: roomId ?? null,
    localPlayer: localPlayer ?? null,
    onRoomState: (players) => {
      const world = worldRef.current;
      if (!world) return;
      const { width, height } = sizeRef.current;
      const newFish = players.map((p) => spawnRemoteFish(world, p, width, height, configRef.current.spriteScale));
      fishesRef.current = [...fishesRef.current, ...newFish];
      setFishIds(fishesRef.current.map((f) => f.id));
    },
    onPlayerJoin: (player) => {
      const world = worldRef.current;
      if (!world) return;
      const { width, height } = sizeRef.current;
      const fish = spawnRemoteFish(world, player, width, height, configRef.current.spriteScale);
      fishesRef.current = [...fishesRef.current, fish];
      setFishIds(fishesRef.current.map((f) => f.id));
      addKillMessage(`${player.name} joined the tank`);
    },
    onPlayerLeave: (playerId) => {
      const world = worldRef.current;
      const fish = fishesRef.current.find((f) => f.playerId === playerId);
      if (fish) {
        addKillMessage(`${fish.playerName || 'A player'} left the tank`);
        if (world) Matter.World.remove(world, fish.body);
      }
      fishesRef.current = fishesRef.current.filter((f) => f.playerId !== playerId);
      setFishIds(fishesRef.current.map((f) => f.id));
    },
    onFoodDrop: (data: FoodDropData) => {
      if (data.ownerId === localPlayerRef.current?.id) return;
      const world = worldRef.current;
      const el = containerRef.current;
      if (!world || !el) return;
      spawnFoodPellet(world, el, data.foodId, data.x, data.y, data.ownerColor, data.ownerId);
    },
    onFoodEaten: (data: FoodEatenData) => {
      const world = worldRef.current;
      if (!world) return;
      const entry = foodRef.current.get(data.foodId);
      if (entry) {
        entry.el.remove();
        Matter.World.remove(world, entry.body);
        foodRef.current.delete(data.foodId);
      }
      if (data.eaterId === localPlayerRef.current?.id) return;
      const eater = fishesRef.current.find((f) => f.playerId === data.eaterId);
      if (!eater || eater.sizeLevel === undefined) return;
      
      const owner = fishesRef.current.find(f => f.playerId === data.ownerId);
      const isOwnFood = data.ownerId === data.eaterId;
      applyFishSizeChange(eater, isOwnFood, data.eaterId, eater.playerName, owner?.playerName, data.ownerId);
    },
    onFishPosition: (data: FishPositionData) => {
      const fish = fishesRef.current.find((f) => f.playerId === data.playerId);
      if (!fish) return;
      fish.networkTarget = { x: data.x, y: data.y };
      fish.facing = data.flipX ? 'left' : 'right';
      if (fish.isDying) {
        fish.isDying = false;
        fish.frameIndex = 0;
        (fish.body as Matter.Body & { isSensor: boolean }).isSensor = false;
      }
      fish.state = data.state as typeof fish.state;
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
    onChatMessage: (data: ChatMessageData) => {
      const fish = fishesRef.current.find(f => f.playerId === data.playerId);
      showChatBubble(data.playerId, data.message, fish?.playerName || 'Someone', fish?.playerColor || '#fff');
    },
  });

  const killFish = useCallback((id: string) => {
    const fish = fishesRef.current.find((f) => f.id === id);
    if (!fish || fish.isDying) return;

    // Only allow manual suicide (clicking own fish)
    const lp = localPlayerRef.current;
    const lid = lp?.id ?? 'local';
    const isVictimLocal = fish.playerId === lid || (lid === 'local' && fish.isLocal);

    if (!isVictimLocal) return;

    fish.state = 'die';
    fish.isDying = true;
    fish.frameIndex = 0;
    fish.frameTimer = 0;
    fish.killCount = 0; // Reset kill count
    (fish.body as Matter.Body & { isSensor: boolean }).isSensor = true;
    Matter.Body.setVelocity(fish.body, { x: fish.body.velocity.x * 0.3, y: -1 });

    addKillMessage('You committed suicide');
    emitFishDied(lid);
    setKillUpdateVersion(v => v + 1);
  }, [addKillMessage, emitFishDied]);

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

  const applyFishSizeChange = useCallback((
    fish: FishEntity,
    isOwnFood: boolean,
    eaterId: string,
    eaterName?: string,
    ownerName?: string,
    ownerId?: string
  ) => {
    const currentLevel = fish.sizeLevel ?? DEFAULT_SIZE_LEVEL;
    if (isOwnFood) {
      fish.eatCount++;
      if (fish.eatCount % Math.max(1, configRef.current.eatToGrow) !== 0) return;
      const newLevel = growLevel(currentLevel);
      if (newLevel === currentLevel) return;
      fish.sizeLevel = newLevel;
      const newScale = configRef.current.spriteScale * scaleForLevel(newLevel);
      const factor = newScale / fish.scale;
      Matter.Body.scale(fish.body, factor, factor);
      fish.scale = newScale;
    } else {
      const newLevel = shrinkLevel(currentLevel);
      if (newLevel <= 0) {
        if (!fish.isDying) {
          fish.state = 'die';
          fish.isDying = true;
          fish.frameIndex = 0;
          fish.frameTimer = 0;
          fish.killCount = 0; // Reset victim kill count
          (fish.body as Matter.Body & { isSensor: boolean }).isSensor = true;
          Matter.Body.setVelocity(fish.body, { x: fish.body.velocity.x * 0.3, y: -1 });
          if (fish.isLocal !== false) emitFishDied(eaterId);

          // Increment killer's kill count
          if (ownerId) {
            const killer = fishesRef.current.find(f => f.playerId === ownerId || (ownerId === 'local' && f.isLocal));
            if (killer) killer.killCount++;
          }

          // Kill Messages
          const victimName = fish.playerName || 'A fish';
          const lp = localPlayerRef.current;
          const isVictimLocal = eaterId === lp?.id || eaterId === 'local';
          const killerName = ownerName || 'Someone';
          const isKillerLocal = !isOwnFood && (ownerName === lp?.name || ownerName === 'Local fish');

          if (isOwnFood) {
            if (isVictimLocal) {
              addKillMessage('You committed suicide');
            } else {
              addKillMessage(`${victimName} committed suicide`);
            }
          } else {
            if (isVictimLocal) {
              addKillMessage(`${killerName} killed you`);
            } else if (isKillerLocal) {
              addKillMessage(`You killed ${victimName}`);
            } else {
              addKillMessage(`${killerName} killed ${victimName}`);
            }
          }
        }
      } else {
        fish.sizeLevel = newLevel;
        const newScale = configRef.current.spriteScale * scaleForLevel(newLevel);
        const factor = newScale / fish.scale;
        Matter.Body.scale(fish.body, factor, factor);
        fish.scale = newScale;
      }
    }
  }, [emitFishDied, addKillMessage]);

  const handleTankClick = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    const engine = engineRef.current;
    const world = worldRef.current;
    const el = containerRef.current;
    if (!engine || !world || !el) return;

    const lp = localPlayerRef.current;
    const ownerId = lp?.id ?? 'local';
    
    // Check if local player fish is dead
    const localFish = fishesRef.current.find(f => f.playerId === ownerId || (ownerId === 'local' && f.isLocal));
    if (localFish?.isDying) return;

    const activeFoodCount = Array.from(foodRef.current.values()).filter(f => f.ownerId === ownerId).length;
    
    if (activeFoodCount >= 5) return;

    const rect = el.getBoundingClientRect();
    const cx = e.clientX - rect.left;
    const cy = e.clientY - rect.top;
    const maxToSpawn = Math.min(configRef.current.foodPerClick, 5 - activeFoodCount);
    // Always use the latest customColor for food dropped by the local player
    const ownerColor = customColor;

    for (let i = 0; i < maxToSpawn; i++) {
      const x = cx + (Math.random() * 30 - 15);
      const y = cy + (Math.random() * 30 - 15);
      const foodId = generateId();
      spawnFoodPellet(world, el, foodId, x, y, ownerColor, ownerId);
      if (lp && roomId) {
        emitFoodDrop(foodId, x, y, ownerColor);
      }
    }
  }, [spawnFoodPellet, emitFoodDrop, roomId, customColor]);

  // Sync local fish identity when customization changes
  useEffect(() => {
    const localId = localPlayerRef.current?.id ?? 'local';
    const localFish = fishesRef.current.find(f => f.playerId === localId || (localId === 'local' && f.isLocal));
    if (localFish) {
      localFish.playerName = customName;
      localFish.playerColor = customColor;
    }
  }, [customName, customColor]);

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

    // Spawn local player fish
    const lp = localPlayerRef.current;
    const lid = lp?.id ?? 'local';
    const scale = cfg.spriteScale * scaleForLevel(DEFAULT_SIZE_LEVEL);
    const lx = randomBetween(60, width - 60);
    const ly = randomBetween(60, height - 60);
    const body = createFishBody(lx, ly, scale, 'gold');
    Matter.World.add(world, body);
    const localFish: FishEntity = {
      id: `player-${lid}`,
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
      killCount: 0,
      creatureType: 'gold',
      playerId: lid,
      playerName: customName,
      playerColor: customColor,
      isLocal: true,
      sizeLevel: DEFAULT_SIZE_LEVEL,
    };
    fishesRef.current = [...fishesRef.current, localFish];
    setFishIds(fishesRef.current.map((f) => f.id));

    if (lp && roomId) {
      positionIntervalRef.current = setInterval(() => {
        const lf = fishesRef.current.find((f) => f.playerId === lp.id);
        if (!lf) return;
        emitPosition(lf.body.position.x, lf.body.position.y, lf.facing === 'left', lf.state);
      }, 50);
    }

    Matter.Events.on(engine, 'collisionStart', (event) => {
      for (const pair of event.pairs) {
        const { bodyA, bodyB } = pair;
        const foodBody = bodyA.label === 'food' ? bodyA : bodyB.label === 'food' ? bodyB : null;
        if (!foodBody) continue;
        const other = foodBody === bodyA ? bodyB : bodyA;
        if (other.label === 'fish') {
          const fish = fishesRef.current.find((f) => f.body === other);
          if (!fish || fish.isDying) continue;
          if (fish.isLocal === false) continue;

          let foodId: string | null = null;
          let foodOwnerId: string | undefined;
          for (const [fid, food] of foodRef.current) {
            if (food.body === foodBody) { foodId = fid; foodOwnerId = food.ownerId; break; }
          }
          if (!foodId) continue;

          const foodEntry = foodRef.current.get(foodId)!;
          foodEntry.el.remove();
          Matter.World.remove(worldRef.current!, foodBody);
          foodRef.current.delete(foodId);

          const lp = localPlayerRef.current;
          const isOwnFood = !foodOwnerId || !lp || foodOwnerId === lp.id;
          
          const eaterName = fish.playerName || lp?.name || 'Local fish';
          const ownerFish = fishesRef.current.find(f => f.playerId === foodOwnerId);
          const ownerName = ownerFish?.playerName || (foodOwnerId === lp?.id ? lp?.name : (foodOwnerId === 'local' ? 'Local fish' : undefined));

          applyFishSizeChange(fish, isOwnFood, fish.playerId ?? fish.id, eaterName, ownerName, foodOwnerId);

          if (lp && roomId) {
            emitFoodEaten(foodId, fish.playerId ?? fish.id, foodOwnerId ?? lp.id);
          }
        } else if (other.label === 'ground') {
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

    return () => {
      cancelAnimationFrame(rafRef.current);
      Matter.Events.off(engine, 'collisionStart');
      for (const food of foodRef.current.values()) food.el.remove();
      foodRef.current.clear();
      Matter.Engine.clear(engine);
      Matter.World.clear(world, false);
      if (positionIntervalRef.current) clearInterval(positionIntervalRef.current);
    };
  }, [removeFood, applyFishSizeChange, emitFoodEaten, emitPosition, roomId, localPlayer?.id]);

  // Sync gold fish count from config
  useEffect(() => {
    const world = worldRef.current;
    if (!world) return;
    const { width, height } = sizeRef.current;
    const current = fishesRef.current.filter((f) => !f.isDying && f.creatureType === 'gold' && !f.playerId);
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
        // Enforce screen boundaries
        const padding = 20;
        const pos = fish.body.position;
        let clampedX = pos.x;
        let clampedY = pos.y;
        if (pos.x < padding) clampedX = padding;
        else if (pos.x > width - padding) clampedX = width - padding;
        if (pos.y < padding) clampedY = padding;
        else if (pos.y > height - padding) clampedY = height - padding;
        
        if (clampedX !== pos.x || clampedY !== pos.y) {
          Matter.Body.setPosition(fish.body, { x: clampedX, y: clampedY });
          Matter.Body.setVelocity(fish.body, { x: fish.body.velocity.x * -0.5, y: fish.body.velocity.y * -0.5 });
        }

        if (fish.isLocal !== false) {
          if (fish.isDying) {
            applyDieForce(fish);
          } else {
            updateFishAI(fish, deltaMs, cfg, width, height, foodPositions);
            applySwimForce(fish, cfg);
          }
        } else if (fish.networkTarget) {
          // Lerp remote fish toward latest broadcast position (frame-rate independent)
          const t = 1 - Math.pow(0.01, deltaMs / 1000);
          const nx = fish.body.position.x + (fish.networkTarget.x - fish.body.position.x) * t;
          const ny = fish.body.position.y + (fish.networkTarget.y - fish.body.position.y) * t;
          Matter.Body.setPosition(fish.body, { x: nx, y: ny });
        }

        // Advance animation frame (all fish)
        fish.frameTimer += deltaMs;
        const dur = FRAME_DURATIONS[fish.state];
        if (fish.frameTimer >= dur) {
          fish.frameTimer = 0;
          fish.frameIndex++;
          const total = getFrameCount(fish.creatureType, fish.state);
          if (fish.frameIndex >= total) {
            if (fish.state === 'die') {
              fish.frameIndex = total - 1;
              if (fish.isLocal !== false) toRemove.push(fish.id);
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
          // Transform is now handled by canvas for name consistency
          refs.button.style.transform = '';
          refs.button.style.opacity = fish.isDying ? '0.7' : '1';
          if (refs.canvas.width !== w) refs.canvas.width = w;
          if (refs.canvas.height !== h) refs.canvas.height = h;
          // Apply flip to canvas only
          refs.canvas.style.transform = `scaleX(${fish.facing === 'left' ? -1 : 1})`;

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
      let localFoodCount = 0;
      const localId = localPlayerRef.current?.id ?? 'local';
      for (const food of foodRef.current.values()) {
        food.el.style.left = `${food.body.position.x}px`;
        food.el.style.top = `${food.body.position.y}px`;
        if (food.ownerId === localId) localFoodCount++;
      }

      if (foodCounterRef.current) {
        foodCounterRef.current.innerText = `🍔 ${5 - localFoodCount}/5`;
      }

      if (toRemove.length > 0) {
        const world = worldRef.current;
        if (!world) { rafRef.current = requestAnimationFrame(loop); return; }
        fishesRef.current = fishes.filter((f) => {
          if (toRemove.includes(f.id)) {
            Matter.World.remove(world, f.body);
            // Respawn local player fish after 3s
            if (f.isLocal && f.playerId) {
              setTimeout(() => {
                const respawnLp = localPlayerRef.current;
                if (!respawnLp) return;
                const w = worldRef.current;
                const { width: w2, height: h2 } = sizeRef.current;
                if (!w) return;
                const sc = configRef.current.spriteScale * scaleForLevel(DEFAULT_SIZE_LEVEL);
                const nx = randomBetween(60, w2 - 60);
                const ny = randomBetween(60, h2 - 60);
                const rb = createFishBody(nx, ny, sc, 'gold');
                Matter.World.add(w, rb);
                const respawnedFish: FishEntity = {
                  id: `player-${respawnLp.id}`,
                  body: rb,
                  state: 'idle',
                  frameIndex: 0,
                  frameTimer: 0,
                  facing: 'right',
                  targetPoint: null,
                  scale: sc,
                  speed: randomBetween(0.8, 1.4),
                  isDying: false,
                  idleTimer: 0,
                  idleTimeout: randomBetween(IDLE_TO_SWIM_MIN_MS, IDLE_TO_SWIM_MAX_MS),
                  eatCount: 0,
                  creatureType: 'gold',
                  playerId: respawnLp.id,
                  playerName: respawnLp.name,
                  playerColor: respawnLp.color,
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

        if (cfg.autoRespawn) {
          const aliveGold = fishesRef.current.filter((f) => !f.isDying && f.creatureType === 'gold' && !f.playerId).length;
          const aliveWhale = fishesRef.current.filter((f) => !f.isDying && f.creatureType === 'whale' && !f.playerId).length;
          const neededGold = cfg.goldFishCount - aliveGold;
          const neededWhale = cfg.whaleCount - aliveWhale;
          const spawnedGold = neededGold > 0
            ? Array.from({ length: neededGold }, () => spawnFish(world, width, height, cfg.spriteScale, 'gold'))
            : [];
          const spawnedWhale = neededWhale > 0
            ? Array.from({ length: neededWhale }, () => spawnFish(world, width, height, cfg.spriteScale, 'whale'))
            : [];
          fishesRef.current = [...fishesRef.current, ...spawnedGold, ...spawnedWhale];
        }

        // setState only here — structural change
        setFishIds(fishesRef.current.map((f) => f.id));
      }

      rafRef.current = requestAnimationFrame(loop);
    };

    rafRef.current = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafRef.current);
  }, [localPlayer]);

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
        const lid = localPlayerRef.current?.id ?? 'local';
        const isLocal = fish.isLocal || fish.playerId === lid;
        return (
          <Fish 
            key={id} 
            entity={fish} 
            onKill={killFish} 
            onRef={handleRef} 
            playerName={isLocal ? customName : fish.playerName}
            playerColor={isLocal ? customColor : fish.playerColor}
            killCount={fish.killCount}
            message={chatMessages[fish.playerId || (fish.isLocal ? lid : 'unnamed')]?.message}
          />
        );
      })}

      {/* Chat History & Input */}
      <div 
        className="absolute bottom-16 left-4 flex flex-col gap-2 pointer-events-none"
        style={{ zIndex: 1000 }}
      >
        <div 
          ref={chatScrollRef}
          className="max-h-40 w-64 overflow-y-auto rounded-lg bg-black/30 p-2 backdrop-blur-sm pointer-events-auto"
          style={{ scrollbarWidth: 'none' }}
        >
          {chatHistory.length === 0 && (
            <div className="text-[10px] text-white/30 italic">No messages yet...</div>
          )}
          {chatHistory.map((msg, i) => (
            <div key={i} className="mb-1 text-[11px] leading-tight break-words">
              <span style={{ color: msg.color }} className="font-bold">{msg.name}: </span>
              <span className="text-white/90">{msg.message}</span>
            </div>
          ))}
        </div>
        
        <form 
          onSubmit={handleChatSubmit}
          className="flex gap-2 pointer-events-auto"
          onClick={(e) => e.stopPropagation()}
        >
          <input
            type="text"
            value={chatInput}
            onChange={(e) => setChatInput(e.target.value)}
            placeholder="Type a message..."
            className="w-full rounded-lg bg-black/40 px-3 py-1 text-sm text-white placeholder-white/50 outline-none backdrop-blur-sm focus:bg-black/60 border border-white/10"
          />
        </form>
      </div>

      <button
        onClick={handleConfigClick}
        className="absolute right-4 top-4 rounded-lg bg-white/20 px-3 py-2 text-sm text-white backdrop-blur-sm hover:bg-white/30"
      >
        ⚙️ Config
      </button>

      <ConfigModal isOpen={isConfigOpen} onClose={() => setIsConfigOpen(false)} />

      <button
        onClick={() => setIsCustomOpen(true)}
        className="absolute right-28 top-4 rounded-lg bg-white/20 px-3 py-2 text-sm text-white backdrop-blur-sm hover:bg-white/30"
      >
        👤 Customize
      </button>

      <button
        onClick={() => navigate('/')}
        className="absolute right-[215px] top-4 rounded-lg bg-red-500/40 px-3 py-2 text-sm text-white backdrop-blur-sm hover:bg-red-500/60"
      >
        🚪 Leave
      </button>

      {isCustomOpen && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-sm rounded-2xl bg-slate-900/90 p-6 shadow-2xl text-white">
            <h2 className="mb-4 text-xl font-bold">Customize Player</h2>
            <div className="space-y-4">
              <label className="block">
                <span className="mb-1 block text-sm opacity-80">Name</span>
                <input
                  type="text"
                  value={customName}
                  onChange={(e) => setCustomName(e.target.value)}
                  className="w-full rounded-lg bg-white/10 px-3 py-2 outline-none focus:bg-white/20"
                />
              </label>
              <label className="block">
                <span className="mb-1 block text-sm opacity-80">Food Color</span>
                <div className="flex items-center gap-3">
                  <input
                    type="color"
                    value={customColor}
                    onChange={(e) => setCustomColor(e.target.value)}
                    className="h-10 w-16 cursor-pointer rounded border-0 bg-transparent"
                  />
                  <span className="font-mono text-sm">{customColor}</span>
                </div>
              </label>
              <div className="flex gap-2 pt-2">
                <button
                  onClick={handleCustomSave}
                  className="flex-1 rounded-lg bg-blue-600 py-2 font-semibold hover:bg-blue-700"
                >
                  Save
                </button>
                <button
                  onClick={() => setIsCustomOpen(false)}
                  className="rounded-lg bg-white/10 px-4 py-2 hover:bg-white/20"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="absolute left-4 top-4 rounded-lg bg-black/30 px-3 py-1 text-sm text-white/80">
        🐟 {fishesRef.current.filter((f) => !f.isDying && f.creatureType === 'gold').length} / {config.goldFishCount}
        {' · '}
        🐳 {fishesRef.current.filter((f) => !f.isDying && f.creatureType === 'whale').length} / {config.whaleCount}
      </div>

      <div 
        ref={foodCounterRef}
        className="absolute bottom-4 left-4 rounded-lg bg-black/30 px-3 py-1 text-sm text-white/80"
      >
        🍔 5/5
      </div>

      <div 
        ref={killMessagesRef}
        className="pointer-events-none absolute right-4 top-16 flex flex-col items-end"
      />
    </div>
  );
};
