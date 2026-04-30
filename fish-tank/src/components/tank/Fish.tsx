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
  // Pass these as props to trigger re-render when they change
  playerName?: string;
  playerColor?: string;
  killCount?: number;
  message?: string;
}

export const Fish = memo(({ entity, onKill, onRef, playerName, playerColor, message, killCount }: FishProps) => {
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

  const displayName = playerName ?? entity.playerName;
  const displayColor = playerColor ?? entity.playerColor;
  const displayKillCount = killCount ?? entity.killCount;

  return (
    <button
      ref={setButtonRef}
      type="button"
      onClick={handleClick}
      className="absolute cursor-pointer border-0 bg-transparent p-0"
      style={{
        left: x - w / 2,
        top: y - h / 2,
        width: w,
        height: h,
        transformOrigin: 'center center',
      }}
      aria-label={displayName ?? 'fish'}
    >
      {message && (
        <div
          style={{
            position: 'absolute',
            bottom: h + 10,
            left: '50%',
            transform: 'translateX(-50%)',
            background: 'white',
            color: '#333',
            padding: '4px 10px',
            borderRadius: '12px',
            fontSize: '12px',
            fontWeight: 'bold',
            boxShadow: '0 4px 12px rgba(0,0,0,0.3)',
            whiteSpace: 'nowrap',
            zIndex: 100,
          }}
        >
          {message}
          {/* Bubble tail */}
          <div
            style={{
              position: 'absolute',
              bottom: '-6px',
              left: '50%',
              transform: 'translateX(-50%)',
              width: '0',
              height: '0',
              borderLeft: '6px solid transparent',
              borderRight: '6px solid transparent',
              borderTop: '6px solid white',
            }}
          />
        </div>
      )}
      <canvas
        ref={setCanvasRef}
        width={w}
        height={h}
        style={{
          display: 'block',
          imageRendering: 'pixelated',
          transform: `scaleX(${entity.facing === 'left' ? -1 : 1})`,
        }}
      />
      {displayName && (
        <div
          style={{
            position: 'absolute',
            bottom: -16,
            left: '50%',
            transform: 'translateX(-50%)',
            whiteSpace: 'nowrap',
            fontSize: 10,
            color: displayColor ?? '#fff',
            background: 'rgba(0,0,0,0.5)',
            borderRadius: 3,
            padding: '1px 4px',
            pointerEvents: 'none',
          }}
        >
          {displayName} {displayKillCount > 0 && `(${displayKillCount})`}
        </div>
      )}
    </button>
  );
});
