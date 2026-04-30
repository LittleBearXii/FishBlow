import { useConfigStore } from '../../store/configStore';

interface ConfigModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const ConfigModal = ({ isOpen, onClose }: ConfigModalProps) => {
  const { config, updateConfig, resetConfig } = useConfigStore();

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
      <div 
        className="relative max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-slate-900/90 p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <button 
          onClick={onClose}
          className="absolute right-4 top-4 text-white/60 hover:text-white"
        >
          ✕
        </button>

        <h1 className="mb-6 text-2xl font-bold text-white">🐠 Fish Tank Config</h1>

        <div className="space-y-5 text-white">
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
                className="w-full h-2 bg-white/20 rounded-lg appearance-none cursor-pointer"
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
                className="w-full h-2 bg-white/20 rounded-lg appearance-none cursor-pointer"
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
                className="w-full h-2 bg-white/20 rounded-lg appearance-none cursor-pointer"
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
                className="w-full h-2 bg-white/20 rounded-lg appearance-none cursor-pointer"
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
              className="w-full h-2 bg-white/20 rounded-lg appearance-none cursor-pointer"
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
              className="w-full h-2 bg-white/20 rounded-lg appearance-none cursor-pointer"
            />
          </label>

          {/* Tank Color */}
          <label className="block">
            <span className="mb-1 block text-sm opacity-80 text-white">Tank Color</span>
            <div className="flex items-center gap-3">
              <input
                type="color"
                value={config.tankColor}
                onChange={(e) => updateConfig({ tankColor: e.target.value })}
                className="h-10 w-16 cursor-pointer rounded border-0 bg-transparent"
              />
              <span className="font-mono text-sm text-white">{config.tankColor}</span>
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
              className="w-full h-2 bg-white/20 rounded-lg appearance-none cursor-pointer"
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
            onClick={onClose}
            className="flex-1 rounded-lg bg-blue-600 py-2 font-semibold text-white hover:bg-blue-700"
          >
            Done
          </button>
          <button
            onClick={() => resetConfig()}
            className="rounded-lg bg-white/10 px-4 py-2 text-sm text-white hover:bg-white/20"
          >
            Reset
          </button>
        </div>
      </div>
    </div>
  );
};
