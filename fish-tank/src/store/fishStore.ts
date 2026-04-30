import { create } from 'zustand';
import Matter from 'matter-js';
import type { FishEntity } from '../types/fish';

interface FishStore {
  fishes: FishEntity[];
  world: Matter.World | null;
  setWorld: (world: Matter.World) => void;
  addFish: (fish: FishEntity) => void;
  killFish: (id: string) => void;
  removeFish: (id: string) => void;
  setFishes: (fishes: FishEntity[]) => void;
}

export const useFishStore = create<FishStore>()((set, get) => ({
  fishes: [],
  world: null,
  setWorld: (world) => set({ world }),
  addFish: (fish) => set((state) => ({ fishes: [...state.fishes, fish] })),
  killFish: (id) => {
    const { fishes } = get();
    const fish = fishes.find((f) => f.id === id);
    if (!fish || fish.isDying) return;

    fish.state = 'die';
    fish.isDying = true;
    fish.frameIndex = 0;
    fish.frameTimer = 0;
    (fish.body as Matter.Body & { isSensor: boolean }).isSensor = true;
    Matter.Body.setVelocity(fish.body, { x: fish.body.velocity.x * 0.3, y: -1 });

    set({ fishes: [...fishes] });
  },
  removeFish: (id) => {
    const { fishes, world } = get();
    const fish = fishes.find((f) => f.id === id);
    if (fish && world) {
      Matter.World.remove(world, fish.body);
    }
    set({ fishes: fishes.filter((f) => f.id !== id) });
  },
  setFishes: (fishes) => set({ fishes }),
}));
