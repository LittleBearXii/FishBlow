// fish-tank/src/pages/HomePage.tsx
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';

function generateRoomId(): string {
  const chars = 'abcdefghijklmnopqrstuvwxyz0123456789';
  return Array.from({ length: 6 }, () => chars[Math.floor(Math.random() * chars.length)]).join('');
}

export const HomePage = () => {
  const navigate = useNavigate();
  const [joinInput, setJoinInput] = useState('');
  const [error, setError] = useState('');

  const handleCreate = () => {
    const roomId = generateRoomId();
    navigate(`/tank/${roomId}/join`);
  };

  const handleJoin = () => {
    const raw = joinInput.trim();
    // Accept full URL or just the roomId
    const match = raw.match(/([a-z0-9]{4,12})(?:\/join)?$/);
    if (!match) { setError('Invalid room link'); return; }
    navigate(`/tank/${match[1]}/join`);
  };

  return (
    <div className="flex h-screen w-screen flex-col items-center justify-center bg-[#0a3d62] text-white gap-6">
      <div className="text-center">
        <div className="text-6xl mb-2">🐟</div>
        <h1 className="text-3xl font-bold">FishBowl</h1>
        <p className="text-white/60 text-sm mt-1">Multiplayer fish tank</p>
      </div>

      <button
        onClick={handleCreate}
        className="rounded-lg bg-blue-500 px-8 py-3 text-lg font-semibold hover:bg-blue-400 transition-colors"
      >
        Create New Tank
      </button>

      <div className="flex flex-col items-center gap-2 w-72">
        <div className="text-white/40 text-sm">— or join existing —</div>
        <input
          type="text"
          placeholder="Paste room link or ID..."
          value={joinInput}
          onChange={(e) => { setJoinInput(e.target.value); setError(''); }}
          onKeyDown={(e) => e.key === 'Enter' && handleJoin()}
          className="w-full rounded-lg bg-white/10 px-4 py-2 text-sm placeholder-white/30 outline-none focus:bg-white/20"
        />
        {error && <div className="text-red-400 text-xs">{error}</div>}
        <button
          onClick={handleJoin}
          className="w-full rounded-lg bg-green-600 px-4 py-2 text-sm font-semibold hover:bg-green-500 transition-colors"
        >
          Join Tank
        </button>
      </div>
    </div>
  );
};
