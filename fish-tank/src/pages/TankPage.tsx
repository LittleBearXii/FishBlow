import { useEffect, useState } from 'react';
import { FishTank } from '../components/tank/FishTank';
import { preloadSprites } from '../utils/spriteLoader';

export const TankPage = () => {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    preloadSprites().then(() => setReady(true));
  }, []);

  if (!ready) {
    return (
      <div className="flex h-screen w-screen items-center justify-center bg-[#0a3d62] text-white">
        Loading...
      </div>
    );
  }

  return <FishTank />;
};
