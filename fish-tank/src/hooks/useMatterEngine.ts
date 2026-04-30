import { useEffect, useRef } from 'react';
import Matter from 'matter-js';
import { createTankEngine } from '../physics/engine';

export const useMatterEngine = (width: number, height: number) => {
  const engineRef = useRef<Matter.Engine | null>(null);
  const worldRef = useRef<Matter.World | null>(null);

  useEffect(() => {
    if (width === 0 || height === 0) return;
    const { engine, world } = createTankEngine(width, height);
    engineRef.current = engine;
    worldRef.current = world;

    return () => {
      Matter.Engine.clear(engine);
      Matter.World.clear(world, false);
    };
  }, [width, height]);

  return { engineRef, worldRef };
};
