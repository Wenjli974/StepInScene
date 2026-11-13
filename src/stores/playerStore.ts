import { create } from 'zustand';

interface PlayerStore {
  // 玩家位置
  position: [number, number, number];
  setPosition: (pos: [number, number, number]) => void;
  
  // 目标位置（点击移动）
  targetPosition: [number, number, number] | null;
  setTargetPosition: (pos: [number, number, number] | null) => void;
  
  // 玩家朝向
  rotation: number;
  setRotation: (rot: number) => void;
  
  // 是否正在移动
  isMoving: boolean;
  setIsMoving: (moving: boolean) => void;
  
  // 移动速度
  speed: number;
  
  // 靠近的NPC
  nearbyNPCId: string | null;
  setNearbyNPC: (id: string | null) => void;
}

export const usePlayerStore = create<PlayerStore>((set) => ({
  position: [0, 0, 5],
  setPosition: (pos) => set({ position: pos }),
  
  targetPosition: null,
  setTargetPosition: (pos) => set({ targetPosition: pos }),
  
  rotation: 0,
  setRotation: (rot) => set({ rotation: rot }),
  
  isMoving: false,
  setIsMoving: (moving) => set({ isMoving: moving }),
  
  speed: 4,
  
  nearbyNPCId: null,
  setNearbyNPC: (id) => set({ nearbyNPCId: id }),
}));
