import { create } from 'zustand';
import * as THREE from 'three';

// =========== THAM SỐ CẤU HÌNH ===========
const isMobile =
  /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(
    navigator.userAgent
  ) || window.innerWidth < 768;

export const CONFIG = {
  swordCount: isMobile ? 220 : 360,
  pathHistoryLength: 300,
  maxSpeed: 55,
  sprintSpeed: 85,
  steerForce: 45,
  separationDist: 2.5,
  separationForce: 12,
  noiseScale: 0.3,
  noiseStrength: 1.6,
  formationRadius: 1.5,
  // Đĩa hoa liên hoa
  discMinRadius: 3.5,
  discMaxRadius: 18,
  discRotateSpeed: 0.8,
  // Quả cầu kiếm
  sphereRadius: 7.5,
  sphereRotateSpeed: 1.2,
  // Trận thông thiên
  pillarRadius: 9,
  pillarHeight: 32,
  pillarSpeed: 42,
};

// Giá trị cấu hình mặc định
const DEFAULT_CONFIG = {
  swordCount: isMobile ? 220 : 360,
  maxSpeed: 55,
  sprintSpeed: 85,
  steerForce: 45,
};

// Kiểu dữ liệu cấu hình
interface ConfigState {
  swordCount: number;
  maxSpeed: number;
  sprintSpeed: number;
  steerForce: number;
}

// 4 thế tay chính theo thiết kế:
// 1. TWO_FINGERS: Kiếm chỉ 2 ngón (trỏ + giữa duỗi, áp út + út gập) -> Boids / Flow Swarm
// 2. OPEN_PALM: Xòe 5 ngón -> Đĩa hoa hướng tâm đối diện camera
// 3. FIST: Nắm đấm -> Quả cầu xoắn ốc rỗng tiếp tuyến quay tròn
// 4. SPIDERMAN: Thế tay 🤟 (cái + trỏ + út duỗi, giữa + áp út gập) -> Kiếm dựng đứng phi thiên + Pháp trận
export type GestureMode = 'TWO_FINGERS' | 'OPEN_PALM' | 'FIST' | 'SPIDERMAN';

// Metadata kiếm trận
export const FORMATION_META: Record<GestureMode, { name: string; emoji: string; color: string; desc: string }> = {
  TWO_FINGERS: {
    name: 'Thanh Phong Kiếm Chỉ',
    emoji: '✌️',
    color: '#00f59b',
    desc: 'Kiếm chỉ 2 ngón · Du long lượn theo tay',
  },
  OPEN_PALM: {
    name: 'Vạn Kiếm Quy Hoa',
    emoji: '🖐️',
    color: '#05d5a0',
    desc: 'Xòe 5 ngón · Đĩa hoa hướng tâm xoay chậm',
  },
  FIST: {
    name: 'Hỗn Nguyên Kiếm Cầu',
    emoji: '✊',
    color: '#ffb733',
    desc: 'Nắm đấm · Quả cầu xoắn ốc tiếp tuyến',
  },
  SPIDERMAN: {
    name: 'Thông Thiên Kiếm Trận',
    emoji: '🤟',
    color: '#ffd700',
    desc: 'Thế tay 🤟 · Kiếm phi thăng kích hoạt pháp trận',
  },
};

interface HandState {
  targetPosition: THREE.Vector3;
  isTracking: boolean;
  gestureMode: GestureMode;
  pathHistory: THREE.Vector3[];
  lastDirection: THREE.Vector3;
  config: ConfigState;
  useMouse: boolean;
  mousePosition: THREE.Vector3;

  setTarget: (pos: THREE.Vector3) => void;
  setTracking: (tracking: boolean) => void;
  setGestureMode: (mode: GestureMode) => void;
  updatePath: (pos: THREE.Vector3) => void;
  extendPath: () => void;
  setConfig: (updates: Partial<ConfigState>) => void;
  resetConfig: () => void;
  setUseMouse: (useMouse: boolean) => void;
  setMousePosition: (pos: THREE.Vector3) => void;
  cycleGestureMode: () => void;
}

export const useHandStore = create<HandState>((set, get) => ({
  targetPosition: new THREE.Vector3(0, 0, 0),
  isTracking: false,
  gestureMode: 'TWO_FINGERS',
  pathHistory: Array.from(
    { length: CONFIG.pathHistoryLength },
    () => new THREE.Vector3(0, 0, 0)
  ),
  lastDirection: new THREE.Vector3(0, 0, 0),
  config: { ...DEFAULT_CONFIG },
  useMouse: false,
  mousePosition: new THREE.Vector3(0, 0, 0),

  setTarget: (pos) => set({ targetPosition: pos }),

  setTracking: (tracking) => set({ isTracking: tracking }),

  setGestureMode: (mode) => set({ gestureMode: mode }),

  setConfig: (updates) =>
    set((state) => ({
      config: { ...state.config, ...updates },
    })),

  resetConfig: () => set({ config: { ...DEFAULT_CONFIG } }),

  setUseMouse: (useMouse) => set({ useMouse }),

  setMousePosition: (pos) => set({ mousePosition: pos }),

  cycleGestureMode: () => {
    const currentMode = get().gestureMode;
    const modes: GestureMode[] = ['TWO_FINGERS', 'OPEN_PALM', 'FIST', 'SPIDERMAN'];
    const currentIndex = modes.indexOf(currentMode);
    const nextIndex = (currentIndex + 1) % modes.length;
    set({ gestureMode: modes[nextIndex] });
  },

  updatePath: (pos) => {
    const { pathHistory, lastDirection } = get();
    const last = pathHistory[0];
    const diff = pos.clone().sub(last);
    const dist = diff.length();

    if (dist > 0.08) {
      lastDirection.copy(diff.normalize());
      pathHistory.pop();
      pathHistory.unshift(pos.clone());
    }
  },

  extendPath: () => {
    const { pathHistory, lastDirection } = get();
    if (lastDirection.length() < 0.01) return;

    const last = pathHistory[0];
    const newPoint = last
      .clone()
      .add(lastDirection.clone().multiplyScalar(0.35));
    pathHistory.pop();
    pathHistory.unshift(newPoint);
  },
}));
