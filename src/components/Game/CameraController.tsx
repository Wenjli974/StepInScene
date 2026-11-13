import { useFrame, useThree } from '@react-three/fiber';
import { usePlayerStore } from '@/stores/playerStore';
import { useGameStore } from '@/stores/gameStore';
import * as THREE from 'three';
import { useRef } from 'react';

export function CameraController() {
  const { camera } = useThree();
  const playerPosition = usePlayerStore((state) => state.position);
  const mode = useGameStore((state) => state.mode);
  const targetRef = useRef(new THREE.Vector3());
  
  useFrame(() => {
    // 计算目标位置
    const targetPos = new THREE.Vector3(
      playerPosition[0],
      playerPosition[1] + 6,
      playerPosition[2] + 10
    );
    
    // 在对话模式下稍微拉近
    if (mode !== 'explore') {
      targetPos.y -= 1;
      targetPos.z -= 2;
    }
    
    // 平滑移动摄像机
    targetRef.current.lerp(targetPos, 0.05);
    camera.position.copy(targetRef.current);
    
    // 看向玩家
    camera.lookAt(
      playerPosition[0],
      playerPosition[1] + 1,
      playerPosition[2]
    );
  });
  
  return null;
}
