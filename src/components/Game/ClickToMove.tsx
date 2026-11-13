import { useThree } from '@react-three/fiber';
import { usePlayerStore } from '@/stores/playerStore';
import { useGameStore } from '@/stores/gameStore';
import * as THREE from 'three';

export function ClickToMove() {
  const { camera, raycaster } = useThree();
  const setTargetPosition = usePlayerStore((state) => state.setTargetPosition);
  const mode = useGameStore((state) => state.mode);
  
  const handleClick = (event: THREE.Event) => {
    // 只在探索模式下允许点击移动
    if (mode !== 'explore') return;
    
    const threeEvent = event as unknown as { point: THREE.Vector3 };
    if (threeEvent.point) {
      // 限制移动范围
      const x = Math.max(-18, Math.min(18, threeEvent.point.x));
      const z = Math.max(-6, Math.min(10, threeEvent.point.z));
      
      setTargetPosition([x, 0, z]);
    }
  };
  
  return (
    <mesh
      rotation={[-Math.PI / 2, 0, 0]}
      position={[0, 0, 0]}
      onClick={handleClick}
      visible={false}
    >
      <planeGeometry args={[100, 100]} />
      <meshBasicMaterial transparent opacity={0} />
    </mesh>
  );
}
