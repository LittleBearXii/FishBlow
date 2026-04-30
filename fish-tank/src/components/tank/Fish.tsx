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
