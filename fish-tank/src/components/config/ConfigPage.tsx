import { useNavigate } from 'react-router-dom';
import { useConfigStore } from '../../store/configStore';

export const ConfigPage = () => {
  const navigate = useNavigate();
  const { config, updateConfig, resetConfig } = useConfigStore();

  return (
    <div
      className="min-h-screen p-6 text-white"
      style={{
        background: config.tankColor,
        ...(config.bgImageUrl
          ? { backgroundImage: `url(${config.bgImageUrl})`, backgroundSize: 'cover', backgroundPosition: 'center' }
          : {}),
      }}
    >
      <div className="mx-auto max-w-lg rounded-2xl bg-black/40 p-6 backdrop-blur-md">
        <h1 className="mb-6 text-2xl font-bold">🐠 Fish Tank Config</h1>

        <div className="space-y-5">
          {/* Gold Fish */}
          <div className="rounded-xl bg-white/10 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-sm">🐟 Gold Fish</span>
              <label className="flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  checked={config.showGoldFish}
                  onChange={(e) => updateConfig({ showGoldFish: e.target.checked })}
                  className="h-4 w-4"
                />
                <span className="text-sm">Show</span>
              </label>
            </div>
            <label className="block">
              <span className="mb-1 block text-sm opacity-80">
                Count: <strong>{config.goldFishCount}</strong>
              </span>
              <input
                type="range"
                min={0}
                max={50}
                value={config.goldFishCount}
                onChange={(e) => updateConfig({ goldFishCount: Number(e.target.value) })}
                className="w-full"
              />
            </label>
          </div>

          {/* Whale */}
          <div className="rounded-xl bg-white/10 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-sm">🐳 Whale</span>
              <label className="flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  checked={config.showWhale}
                  onChange={(e) => updateConfig({ showWhale: e.target.checked })}
                  className="h-4 w-4"
                />
                <span className="text-sm">Show</span>
              </label>
            </div>
            <label className="block">
              <span className="mb-1 block text-sm opacity-80">
                Count: <strong>{config.whaleCount}</strong>
              </span>
              <input
                type="range"
                min={0}
                max={10}
                value={config.whaleCount}
                onChange={(e) => updateConfig({ whaleCount: Number(e.target.value) })}
                className="w-full"
              />
            </label>
          </div>

          {/* Food */}
          <div className="rounded-xl bg-white/10 p-4 space-y-3">
            <span className="font-semibold text-sm">🍖 Food</span>
            <label className="block">
              <span className="mb-1 block text-sm opacity-80">
                Per Click: <strong>{config.foodPerClick}</strong>
              </span>
              <input
                type="range"
                min={1}
                max={10}
                value={config.foodPerClick}
                onChange={(e) => updateConfig({ foodPerClick: Number(e.target.value) })}
                className="w-full"
              />
            </label>
            <label className="block">
              <span className="mb-1 block text-sm opacity-80">
                Eats to Grow: <strong>{config.eatToGrow}</strong>
              </span>
              <input
                type="range"
                min={1}
                max={20}
                value={config.eatToGrow}
                onChange={(e) => updateConfig({ eatToGrow: Number(e.target.value) })}
                className="w-full"
              />
            </label>
          </div>

          {/* Base Speed */}
          <label className="block">
            <span className="mb-1 block text-sm opacity-80">
              Speed: <strong>{config.baseSpeed.toFixed(1)}</strong>
            </span>
            <input
              type="range"
              min={0.5}
              max={3}
              step={0.1}
              value={config.baseSpeed}
              onChange={(e) => updateConfig({ baseSpeed: Number(e.target.value) })}
              className="w-full"
            />
          </label>

          {/* Swim Probability */}
          <label className="block">
            <span className="mb-1 block text-sm opacity-80">
              Swim Probability: <strong>{Math.round(config.swimProbability * 100)}%</strong>
            </span>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={config.swimProbability}
              onChange={(e) => updateConfig({ swimProbability: Number(e.target.value) })}
              className="w-full"
            />
          </label>

          {/* Sprite Scale */}
          <label className="block">
            <span className="mb-1 block text-sm opacity-80">
              Sprite Scale: <strong>{config.spriteScale}x</strong>
            </span>
            <input
              type="range"
              min={1}
              max={4}
              step={1}
              value={config.spriteScale}
              onChange={(e) => updateConfig({ spriteScale: Number(e.target.value) })}
              className="w-full"
            />
          </label>

          {/* Background Image URL */}
          <label className="block">
            <span className="mb-1 block text-sm opacity-80">Background Image URL</span>
            <div className="flex gap-2">
              <input
                type="url"
                value={config.bgImageUrl}
                onChange={(e) => updateConfig({ bgImageUrl: e.target.value })}
                placeholder="https://example.com/background.jpg"
                className="flex-1 rounded-lg bg-white/10 px-3 py-2 text-sm placeholder-white/30 outline-none focus:bg-white/20"
              />
              {config.bgImageUrl && (
                <button
                  type="button"
                  onClick={() => updateConfig({ bgImageUrl: '' })}
                  className="rounded-lg bg-white/20 px-3 py-2 text-sm hover:bg-white/30"
                >
                  ✕
                </button>
              )}
            </div>
          </label>

          {/* Tank Color */}
          <label className="block">
            <span className="mb-1 block text-sm opacity-80">Tank Color {config.bgImageUrl && <span className="opacity-50">(hidden by image)</span>}</span>
            <div className="flex items-center gap-3">
              <input
                type="color"
                value={config.tankColor}
                onChange={(e) => updateConfig({ tankColor: e.target.value })}
                className="h-10 w-16 cursor-pointer rounded border-0"
              />
              <span className="font-mono text-sm">{config.tankColor}</span>
            </div>
          </label>

          {/* Water Opacity */}
          <label className="block">
            <span className="mb-1 block text-sm opacity-80">
              Water Opacity: <strong>{Math.round(config.waterOpacity * 100)}%</strong>
            </span>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={config.waterOpacity}
              onChange={(e) => updateConfig({ waterOpacity: Number(e.target.value) })}
              className="w-full"
            />
          </label>

          {/* Toggles */}
          <div className="flex gap-4">
            <label className="flex cursor-pointer items-center gap-2">
              <input
                type="checkbox"
                checked={config.showBubbles}
                onChange={(e) => updateConfig({ showBubbles: e.target.checked })}
                className="h-4 w-4"
              />
              <span className="text-sm">Show Bubbles</span>
            </label>

            <label className="flex cursor-pointer items-center gap-2">
              <input
                type="checkbox"
                checked={config.autoRespawn}
                onChange={(e) => updateConfig({ autoRespawn: e.target.checked })}
                className="h-4 w-4"
              />
              <span className="text-sm">Auto Respawn</span>
            </label>
          </div>
        </div>

        <div className="mt-8 flex gap-3">
          <button
            onClick={() => navigate('/')}
            className="flex-1 rounded-lg bg-blue-500 py-2 font-semibold hover:bg-blue-600"
          >
            ← Back to Tank
          </button>
          <button
            onClick={() => {
              resetConfig();
            }}
            className="rounded-lg bg-white/20 px-4 py-2 text-sm hover:bg-white/30"
          >
            Reset
          </button>
        </div>
      </div>
    </div>
  );
};
