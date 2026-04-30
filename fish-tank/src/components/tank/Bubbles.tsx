import { useMemo } from 'react';

interface BubblesProps {
  width: number;
  height: number;
}

export const Bubbles = ({ width, height }: BubblesProps) => {
  const bubbles = useMemo(
    () =>
      Array.from({ length: 12 }, (_, i) => ({
        id: i,
        left: Math.random() * width,
        size: 4 + Math.random() * 8,
        duration: 4 + Math.random() * 6,
        delay: Math.random() * 5,
      })),
    [width]
  );

  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden">
      {bubbles.map((b) => (
        <div
          key={b.id}
          className="absolute rounded-full border border-white/30 bg-white/10"
          style={{
            left: b.left,
            bottom: 0,
            width: b.size,
            height: b.size,
            animation: `bubbleRise ${b.duration}s ${b.delay}s infinite linear`,
          }}
        />
      ))}
      <style>{`
        @keyframes bubbleRise {
          0%   { transform: translateY(0) translateX(0); opacity: 0.7; }
          50%  { transform: translateY(-${height * 0.5}px) translateX(10px); opacity: 0.5; }
          100% { transform: translateY(-${height}px) translateX(-5px); opacity: 0; }
        }
      `}</style>
    </div>
  );
};
