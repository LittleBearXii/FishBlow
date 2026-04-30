// fish-tank/src/pages/JoinPage.tsx
import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import type { LocalPlayer } from '../types/multiplayer';

const PALETTE = ['#ff6b6b', '#4ecdc4', '#f7c948', '#a87cff', '#7effa0', '#ff9f43'];

function generatePlayerId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

export const JoinPage = () => {
  const { roomId } = useParams<{ roomId: string }>();
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [color, setColor] = useState(PALETTE[0]);
  const [error, setError] = useState('');

  const handleDive = () => {
    if (!name.trim()) { setError('Enter a name'); return; }
    const player: LocalPlayer = { id: generatePlayerId(), name: name.trim(), color };
    navigate(`/tank/${roomId}`, { state: { player } });
  };

  return (
    <div className="flex h-screen w-screen flex-col items-center justify-center bg-[#0a3d62] text-white gap-5">
      <div className="text-center">
        <div className="text-4xl mb-1">🐟</div>
        <p className="text-white/50 text-xs font-mono">Room: {roomId}</p>
      </div>

      <div className="flex flex-col gap-4 w-64">
        <div>
          <label className="text-xs text-white/60 uppercase tracking-wider">Your fish name</label>
          <input
            type="text"
            value={name}
            maxLength={20}
            onChange={(e) => { setName(e.target.value); setError(''); }}
            onKeyDown={(e) => e.key === 'Enter' && handleDive()}
            autoFocus
            placeholder="Enter name..."
            className="mt-1 w-full rounded-lg bg-white/10 px-4 py-2 placeholder-white/30 outline-none focus:bg-white/20"
          />
          {error && <div className="text-red-400 text-xs mt-1">{error}</div>}
        </div>

        <div>
          <label className="text-xs text-white/60 uppercase tracking-wider">Fish color</label>
          <div className="mt-2 flex gap-3">
            {PALETTE.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setColor(c)}
                className="w-8 h-8 rounded-full transition-transform"
                style={{
                  background: c,
                  border: color === c ? '2px solid white' : '2px solid transparent',
                  transform: color === c ? 'scale(1.2)' : 'scale(1)',
                }}
              />
            ))}
          </div>
        </div>

        <button
          onClick={handleDive}
          className="rounded-lg bg-yellow-500 px-4 py-3 font-semibold text-black hover:bg-yellow-400 transition-colors"
        >
          Dive In 🐟
        </button>
      </div>
    </div>
  );
};
