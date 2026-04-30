import Matter from 'matter-js';

export const createTankEngine = (width: number, height: number) => {
  const engine = Matter.Engine.create({
    gravity: { x: 0, y: 0.05, scale: 0.001 },
  });

  const world = engine.world;

  const walls = [
    Matter.Bodies.rectangle(width / 2, -10, width, 20, { isStatic: true, label: 'wall' }),
    Matter.Bodies.rectangle(width / 2, height + 10, width, 20, { isStatic: true, label: 'ground' }),
    Matter.Bodies.rectangle(-10, height / 2, 20, height, { isStatic: true, label: 'wall' }),
    Matter.Bodies.rectangle(width + 10, height / 2, 20, height, { isStatic: true, label: 'wall' }),
  ];

  Matter.World.add(world, walls);
  return { engine, world };
};
