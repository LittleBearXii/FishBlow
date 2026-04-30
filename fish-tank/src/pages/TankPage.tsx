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
    let cancelled = false;
    preloadSprites().then(() => { if (!cancelled) setReady(true); });
    return () => { cancelled = true; };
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
        <div className="absolute bottom-4 right-4 flex items-center gap-2 rounded-lg bg-black/40 px-3 py-2 text-xs text-white/70 backdrop-blur-sm">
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
