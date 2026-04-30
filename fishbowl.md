# 🐠 Virtual Fish Tank - Project Specification

> แอปพลิเคชันจำลองตู้ปลาแบบ interactive ด้วย React + TypeScript + Tailwind + Matter.js

---

## 📋 Overview

โปรเจกต์นี้เป็นการจำลองตู้ปลา (aquarium simulator) ที่มีปลาพิกเซลอาร์ตว่ายไปมาอย่างเป็นธรรมชาติด้วย physics engine โดยใช้ Matter.js เพื่อจำลองการเคลื่อนไหว การชน และแรงต่างๆ ในน้ำ พร้อมหน้า config แยกสำหรับปรับจำนวนปลาและค่าต่างๆ

### Core Features

- 🎣 แสดงปลาหลายตัวว่ายไปมาแบบสุ่มด้วย sprite animation
- 🌊 ใช้ Matter.js จำลอง physics (buoyancy, drag, boundaries)
- ⚙️ หน้า Config แยกสำหรับปรับจำนวนปลา, ความเร็ว, และค่าอื่นๆ
- 👆 **คลิกที่ปลาเพื่อฆ่า** — เล่น die animation แล้วลบออกจากตู้
- 💾 Persist config ผ่าน localStorage
- 🎨 Pixel-perfect rendering (ไม่ blur sprite)

---

## 🛠️ Tech Stack

| Layer | Technology |
|-------|-----------|
| Framework | React 18+ with TypeScript |
| Styling | Tailwind CSS v3+ |
| Physics | Matter.js |
| State Management | Zustand (หรือ Context API) |
| Router | React Router v6 |
| Build Tool | Vite |
| Package Manager | pnpm (แนะนำ) |

---

## 📁 Project Structure

```
fish-tank/
├── public/
│   └── sprites/
│       ├── idle/          # 4 frames (idle/swim in place) — แบ่งไฟล์ไว้แล้ว
│       │   ├── idle_0.png
│       │   ├── idle_1.png
│       │   ├── idle_2.png
│       │   └── idle_3.png
│       ├── swim/          # 7 frames (swim forward) — แบ่งไฟล์ไว้แล้ว
│       │   ├── swim_0.png
│       │   ├── swim_1.png
│       │   ├── swim_2.png
│       │   ├── swim_3.png
│       │   ├── swim_4.png
│       │   ├── swim_5.png
│       │   └── swim_6.png
│       └── die/           # 4 frames (death animation) — แบ่งไฟล์ไว้แล้ว
│           ├── die_0.png
│           ├── die_1.png
│           ├── die_2.png
│           └── die_3.png
├── src/
│   ├── assets/
│   ├── components/
│   │   ├── tank/
│   │   │   ├── FishTank.tsx           # หน้าจอหลัก (canvas + physics)
│   │   │   ├── Fish.tsx               # ปลาแต่ละตัว (sprite + click handler)
│   │   │   ├── Bubbles.tsx            # decoration
│   │   │   └── TankDecoration.tsx     # หิน, สาหร่าย, ฯลฯ
│   │   ├── config/
│   │   │   ├── ConfigPage.tsx         # หน้า config
│   │   │   ├── FishCountSlider.tsx
│   │   │   ├── SpeedControl.tsx
│   │   │   └── PresetSelector.tsx
│   │   └── shared/
│   │       ├── Layout.tsx
│   │       └── Navigation.tsx
│   ├── hooks/
│   │   ├── useMatterEngine.ts         # custom hook สำหรับ Matter.js
│   │   ├── useSpriteAnimation.ts      # animation frame stepper
│   │   ├── useFishAI.ts               # state machine (idle/swim/die)
│   │   └── useRequestAnimationFrame.ts
│   ├── physics/
│   │   ├── engine.ts                  # สร้าง Matter engine
│   │   ├── fishBody.ts                # factory สำหรับ fish body
│   │   ├── forces.ts                  # buoyancy, drag, wander
│   │   └── boundaries.ts              # ผนังตู้
│   ├── store/
│   │   ├── configStore.ts             # zustand store
│   │   └── fishStore.ts
│   ├── types/
│   │   ├── fish.ts
│   │   ├── config.ts
│   │   └── animation.ts
│   ├── utils/
│   │   ├── spriteLoader.ts
│   │   ├── random.ts
│   │   └── constants.ts
│   ├── pages/
│   │   ├── TankPage.tsx
│   │   └── ConfigPage.tsx
│   ├── App.tsx
│   ├── main.tsx
│   └── index.css
├── index.html
├── vite.config.ts
├── tailwind.config.js
├── tsconfig.json
├── package.json
└── README.md
```

---

## 🎨 Sprite Assets

ไฟล์รูปแบ่งเป็น **frame แยกไฟล์** เรียบร้อยแล้ว ไม่ต้อง crop sprite sheet

### 1. Idle / Swim in Place — 4 frames
ใช้ตอนที่ปลาลอยอยู่กับที่หรือว่ายเบาๆ — animation วนลูปช้าๆ ประมาณ 200ms/frame

### 2. Swim Forward — 7 frames
ใช้ตอนที่ปลาว่ายไปข้างหน้า — animation เร็วขึ้น ประมาณ 80-120ms/frame

### 3. Die — 4 frames
ใช้ตอนที่ user คลิกที่ปลา — เล่น animation ครั้งเดียว (~150ms/frame) แล้วปลาจะลอยขึ้นด้านบนก่อนถูกลบออกจากตู้

### Sprite Convention

- Sprite ต้นฉบับหันหน้า **ไปทางขวา**
- เมื่อปลาว่ายไปทางซ้าย ให้ flip แนวนอน (`transform: scaleX(-1)`)
- ใช้ CSS `image-rendering: pixelated` เพื่อให้ pixel art คมชัดไม่เบลอ

```css
.fish-sprite {
  image-rendering: pixelated;
  image-rendering: -moz-crisp-edges;
  image-rendering: crisp-edges;
}
```

### Sprite Loader Helper

```ts
// src/utils/spriteLoader.ts
export const FRAMES = {
  idle: 4,
  swim: 7,
  die: 4,
} as const;

export type AnimationName = keyof typeof FRAMES;

export const getSpritePath = (anim: AnimationName, frame: number): string =>
  `/sprites/${anim}/${anim}_${frame}.png`;

export const getAllFramePaths = (anim: AnimationName): string[] =>
  Array.from({ length: FRAMES[anim] }, (_, i) => getSpritePath(anim, i));
```

---

## 🔧 Type Definitions

```ts
// src/types/fish.ts
export type FishState = 'idle' | 'swim' | 'die';

export interface FishEntity {
  id: string;
  body: Matter.Body;          // Matter.js body
  state: FishState;
  frameIndex: number;
  frameTimer: number;
  facing: 'left' | 'right';
  targetPoint: { x: number; y: number } | null;
  scale: number;               // ขนาด (สำหรับ variety)
  speed: number;
  isDying: boolean;            // true เมื่อกำลังเล่น die animation
}

// src/types/config.ts
export interface TankConfig {
  fishCount: number;           // 1 - 50
  baseSpeed: number;           // 0.5 - 3.0
  swimProbability: number;     // 0 - 1 (โอกาสเปลี่ยนจาก idle → swim)
  showBubbles: boolean;
  tankColor: string;
  waterOpacity: number;
  spriteScale: number;         // 1 - 4
  autoRespawn: boolean;        // เกิดปลาใหม่อัตโนมัติเมื่อมีปลาตาย
}

export const DEFAULT_CONFIG: TankConfig = {
  fishCount: 8,
  baseSpeed: 1.2,
  swimProbability: 0.3,
  showBubbles: true,
  tankColor: '#0a3d62',
  waterOpacity: 0.85,
  spriteScale: 2,
  autoRespawn: true,
};
```

---

## 🧠 Fish AI State Machine

แต่ละปลาจะมี state machine แบบง่าย:

```
         ┌──────────────┐
         │     IDLE     │◄──────────┐
         │(drift gently) │           │
         └──────┬───────┘           │
                │                   │
      random timer expires          │
                │                   │
                ▼                   │
         ┌──────────────┐    reach target
         │     SWIM     │──────────▶│
         │(chase target) │
         └──────┬───────┘
                │
         user clicks fish ⇣ (ANY → DIE)
                │
                ▼
         ┌──────────────┐
         │     DIE      │───▶ remove from tank after animation
         │  (float up)  │
         └──────────────┘
```

### Transition Logic

- **IDLE → SWIM**: ทุก 2-5 วินาที สุ่มเลือกจุด target ใหม่ในตู้
- **SWIM → IDLE**: เมื่อปลาอยู่ใกล้ target (distance < 20px)
- **ANY → DIE**: เมื่อ **user คลิกที่ปลา** เท่านั้น
  - หยุด apply swim force
  - เปลี่ยน body เป็น sensor (`isSensor: true`) เพื่อไม่ชนปลาตัวอื่น
  - ใส่ upward force เบาๆ ให้ปลาลอยขึ้น
  - เล่น die animation 4 frames จบแล้วลบ entity และ Matter body

---

## 👆 Click-to-Kill Implementation

```tsx
// Fish.tsx
interface FishProps {
  entity: FishEntity;
  onKill: (id: string) => void;
}

export const Fish = memo(({ entity, onKill }: FishProps) => {
  const handleClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (entity.state === 'die') return; // กันคลิกซ้ำ
    onKill(entity.id);
  };

  const { x, y } = entity.body.position;
  const flip = entity.facing === 'left' ? -1 : 1;
  const sprite = getSpritePath(entity.state, entity.frameIndex);

  return (
    <button
      type="button"
      onClick={handleClick}
      className="fish-sprite absolute cursor-pointer border-0 bg-transparent p-0"
      style={{
        transform: `translate(${x}px, ${y}px) scaleX(${flip})`,
        backgroundImage: `url(${sprite})`,
        width: 32 * entity.scale,
        height: 24 * entity.scale,
      }}
      aria-label="fish"
    />
  );
});
```

```ts
// fishStore.ts (zustand) — kill action
killFish: (id: string) => set((state) => {
  const fish = state.fishes.find(f => f.id === id);
  if (!fish || fish.isDying) return state;

  fish.state = 'die';
  fish.isDying = true;
  fish.frameIndex = 0;
  fish.frameTimer = 0;
  fish.body.isSensor = true; // ผ่านทะลุปลาตัวอื่น

  // ดันขึ้นบนเบาๆ
  Matter.Body.applyForce(fish.body, fish.body.position, { x: 0, y: -0.005 });

  return { fishes: [...state.fishes] };
}),

// ลบหลัง die animation จบ
removeFish: (id: string) => set((state) => {
  const fish = state.fishes.find(f => f.id === id);
  if (fish) Matter.World.remove(world, fish.body);
  return { fishes: state.fishes.filter(f => f.id !== id) };
}),
```

---

## ⚙️ Matter.js Setup

### Engine Configuration

```ts
// src/physics/engine.ts
import Matter from 'matter-js';

export const createTankEngine = (width: number, height: number) => {
  const engine = Matter.Engine.create({
    gravity: { x: 0, y: 0.05, scale: 0.001 }, // แรงโน้มถ่วงต่ำ (จำลองน้ำ)
  });

  const world = engine.world;

  // ผนังตู้ (4 ด้าน)
  const walls = [
    Matter.Bodies.rectangle(width / 2, -10, width, 20, { isStatic: true }),
    Matter.Bodies.rectangle(width / 2, height + 10, width, 20, { isStatic: true }),
    Matter.Bodies.rectangle(-10, height / 2, 20, height, { isStatic: true }),
    Matter.Bodies.rectangle(width + 10, height / 2, 20, height, { isStatic: true }),
  ];

  Matter.World.add(world, walls);
  return { engine, world };
};
```

### Fish Body Factory

```ts
// src/physics/fishBody.ts
export const createFishBody = (x: number, y: number, scale = 2) => {
  return Matter.Bodies.rectangle(x, y, 16 * scale, 12 * scale, {
    frictionAir: 0.05,      // drag ในน้ำ
    friction: 0,
    restitution: 0.6,        // เด้งเล็กน้อยเมื่อชนขอบ
    density: 0.001,
    label: 'fish',
  });
};
```

### Swim Force Application

```ts
// src/physics/forces.ts
export const applySwimForce = (fish: FishEntity, config: TankConfig) => {
  if (!fish.targetPoint || fish.state !== 'swim') return;

  const dx = fish.targetPoint.x - fish.body.position.x;
  const dy = fish.targetPoint.y - fish.body.position.y;
  const distance = Math.hypot(dx, dy);

  if (distance < 5) return;

  const forceMagnitude = 0.0003 * config.baseSpeed * fish.speed;
  Matter.Body.applyForce(fish.body, fish.body.position, {
    x: (dx / distance) * forceMagnitude,
    y: (dy / distance) * forceMagnitude,
  });

  fish.facing = dx >= 0 ? 'right' : 'left';
};
```

---

## 🎬 Sprite Animation Hook

```ts
// src/hooks/useSpriteAnimation.ts
import { useRef } from 'react';

interface Config {
  totalFrames: number;
  frameDuration: number; // ms
  loop: boolean;
  onComplete?: () => void;
}

export const useSpriteAnimation = (config: Config) => {
  const frameRef = useRef(0);
  const timerRef = useRef(0);

  const tick = (deltaMs: number) => {
    timerRef.current += deltaMs;
    if (timerRef.current >= config.frameDuration) {
      timerRef.current = 0;
      frameRef.current++;
      if (frameRef.current >= config.totalFrames) {
        if (config.loop) {
          frameRef.current = 0;
        } else {
          frameRef.current = config.totalFrames - 1;
          config.onComplete?.();
        }
      }
    }
    return frameRef.current;
  };

  const reset = () => {
    frameRef.current = 0;
    timerRef.current = 0;
  };

  return { tick, reset, current: () => frameRef.current };
};
```

### Frame Duration ต่อ State

```ts
export const FRAME_DURATIONS: Record<FishState, number> = {
  idle: 200,  // ช้า, วนลูป
  swim: 100,  // เร็ว, วนลูป
  die: 150,   // กลาง, ไม่วน
};
```

---

## 🖼️ Rendering Strategy

มี 2 ตัวเลือก (แนะนำแบบ **A** เพราะรองรับ click event ง่ายกว่า):

### A. DOM-based (React components) — แนะนำ
- ปลาแต่ละตัวเป็น `<button>` ที่มี `position: absolute`
- ใช้ `transform: translate(x, y)` + `scaleX(-1)` สำหรับ flip
- เปลี่ยน `background-image` ตาม frame ปัจจุบัน
- ✅ Click handler ใส่บน element ตรงๆ ได้
- ✅ จำนวนปลา < 100 ตัว ประสิทธิภาพดีมาก

### B. Canvas-based
- Render ทุกปลาบน `<canvas>` ด้วย `ctx.drawImage()`
- ✅ เหมาะถ้ามีปลา 500+ ตัว
- ❌ ต้อง implement hit-detection เองสำหรับคลิกปลา

### DOM Render Loop Pattern

```tsx
// FishTank.tsx
const FishTank = () => {
  const fishes = useFishStore(s => s.fishes);
  const killFish = useFishStore(s => s.killFish);
  const requestRef = useRef<number>();

  useEffect(() => {
    const loop = (time: number) => {
      Matter.Engine.update(engine, 1000 / 60);
      updateFishAI(fishes, config);
      applyForces(fishes, config);
      tickAnimations(fishes);
      requestRef.current = requestAnimationFrame(loop);
    };
    requestRef.current = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(requestRef.current!);
  }, [fishes, config]);

  return (
    <div className="tank relative h-screen w-screen overflow-hidden">
      {fishes.map(fish => (
        <Fish key={fish.id} entity={fish} onKill={killFish} />
      ))}
    </div>
  );
};
```

---

## 📄 Pages & Routing

```tsx
// App.tsx
<BrowserRouter>
  <Layout>
    <Routes>
      <Route path="/" element={<TankPage />} />
      <Route path="/config" element={<ConfigPage />} />
    </Routes>
  </Layout>
</BrowserRouter>
```

### Page 1: Tank (`/`)
- DOM เต็มหน้าจอ แสดงตู้ปลา
- ปุ่มมุมบนขวา → ลิงก์ไปหน้า `/config`
- ปลาว่ายไปมาตาม config ที่ตั้งไว้
- **คลิกที่ปลาเพื่อฆ่า**

### Page 2: Config (`/config`)
- Form สำหรับปรับค่าทั้งหมดใน `TankConfig`
- Preview เล็กๆ มุมล่าง (optional)
- ปุ่ม Save → เขียน localStorage แล้วกลับหน้าตู้

---

## 🗃️ State Management (Zustand)

```ts
// src/store/configStore.ts
import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface ConfigStore {
  config: TankConfig;
  updateConfig: (patch: Partial<TankConfig>) => void;
  resetConfig: () => void;
}

export const useConfigStore = create<ConfigStore>()(
  persist(
    (set) => ({
      config: DEFAULT_CONFIG,
      updateConfig: (patch) =>
        set((state) => ({ config: { ...state.config, ...patch } })),
      resetConfig: () => set({ config: DEFAULT_CONFIG }),
    }),
    { name: 'fish-tank-config' }
  )
);
```

---

## 🎯 Implementation Checklist

### Phase 1: Foundation
- [ ] Init project: `pnpm create vite fish-tank --template react-ts`
- [ ] ติดตั้ง: `matter-js`, `@types/matter-js`, `zustand`, `react-router-dom`, `tailwindcss`
- [ ] Setup Tailwind + base styles + pixelated image rendering
- [ ] วาง sprite assets ใน `public/sprites/{idle,swim,die}/` (frame แยกไฟล์แล้ว)

### Phase 2: Physics Core
- [ ] สร้าง Matter engine + ผนังตู้
- [ ] สร้าง fish body factory
- [ ] ทดสอบ render ปลา 1 ตัวในตู้ (ยังไม่มี sprite)

### Phase 3: Sprite System
- [ ] สร้าง `useSpriteAnimation` hook
- [ ] สร้าง `<Fish>` component ที่รับ entity และ render sprite ตาม state
- [ ] Flip ตามทิศทางการเคลื่อนที่
- [ ] Preload sprites ทั้งหมดตอนเปิดแอป

### Phase 4: AI & Behavior
- [ ] สร้าง state machine (idle/swim/die)
- [ ] Random target picker
- [ ] Apply force toward target
- [ ] Detect "arrived" และเปลี่ยนกลับเป็น idle

### Phase 5: Click-to-Kill
- [ ] ใส่ onClick handler บน `<Fish>`
- [ ] เปลี่ยน state เป็น `die` + ตั้ง `isSensor: true`
- [ ] เล่น die animation ครั้งเดียว
- [ ] ลบ entity และ Matter body หลัง animation จบ
- [ ] (Optional) Auto-respawn ถ้า `config.autoRespawn === true`

### Phase 6: Config Page
- [ ] สร้าง config store ด้วย zustand + persist
- [ ] Build form UI ด้วย Tailwind
- [ ] Live preview
- [ ] Sync config กับ tank แบบ reactive

### Phase 7: Polish
- [ ] เพิ่มฟองอากาศ (CSS animation)
- [ ] เพิ่ม gradient น้ำ + light ray effect
- [ ] Responsive layout
- [ ] Cursor เปลี่ยนเป็น pointer ตอน hover ปลา

---

## 📦 Package.json Dependencies

```json
{
  "dependencies": {
    "react": "^18.3.0",
    "react-dom": "^18.3.0",
    "react-router-dom": "^6.22.0",
    "matter-js": "^0.19.0",
    "zustand": "^4.5.0"
  },
  "devDependencies": {
    "@types/matter-js": "^0.19.6",
    "@types/react": "^18.3.0",
    "@types/react-dom": "^18.3.0",
    "@vitejs/plugin-react": "^4.2.0",
    "typescript": "^5.4.0",
    "vite": "^5.2.0",
    "tailwindcss": "^3.4.0",
    "postcss": "^8.4.0",
    "autoprefixer": "^10.4.0"
  }
}
```

---

## 🚀 Quick Start

```bash
# 1. Install
pnpm create vite fish-tank --template react-ts
cd fish-tank
pnpm add matter-js zustand react-router-dom
pnpm add -D @types/matter-js tailwindcss postcss autoprefixer
pnpm dlx tailwindcss init -p

# 2. Copy sprite assets (frame แยกไฟล์แล้ว)
mkdir -p public/sprites/{idle,swim,die}
# วาง idle_0..3.png, swim_0..6.png, die_0..3.png ในโฟลเดอร์ที่ตรงกัน

# 3. Run
pnpm dev
```

---

## 💡 Tips & Best Practices

1. **อย่าใส่ปลาเยอะเกินไปพร้อมกัน** — เริ่มที่ 5-10 ตัวก่อน แล้วค่อยเพิ่ม
2. **ใช้ `React.memo`** สำหรับ `<Fish>` component เพื่อลด re-render
3. **Decouple physics loop จาก render loop** — ใช้ `requestAnimationFrame` สำหรับ render แต่ Matter.js อัปเดตด้วย fixed timestep
4. **Preload sprites ทั้งหมด** ตอนเปิดแอป ป้องกัน flicker (รวม 15 ไฟล์: 4+7+4)
5. **ใช้ CSS variables** สำหรับสีและขนาด เพื่อให้ config ปรับได้แบบ reactive
6. **Functional approach** — ให้ AI logic และ force calculation เป็น pure function รับ entity state และคืน patch
7. **Click target เพิ่ม hit area** — ถ้าปลาเล็กให้ pad button ด้วย padding แล้ว offset background เพื่อให้คลิกง่ายขึ้นบนมือถือ
8. **กัน click หลุด** — `e.stopPropagation()` เสมอ ป้องกัน parent ไป trigger อย่างอื่น

---

## 🔮 Future Enhancements

- 🍤 ระบบอาหาร (คลิกพื้นที่ว่างเพื่อหยอดอาหาร ปลาจะว่ายมากิน)
- 🐡 ปลาหลายชนิด (sprite sheet หลายแบบ)
- 🎵 Sound effects (bubble pop, splash, click)
- 💾 Save/Load tank snapshots
- 👥 Multiplayer via WebSocket (ดูตู้ปลาร่วมกัน)
- 📊 Stats: ปลาตายไปแล้วกี่ตัว, อยู่นานสุดกี่วินาที

---

**Happy coding! 🐟🌊**
