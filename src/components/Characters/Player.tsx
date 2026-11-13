import { useRef, Suspense } from 'react';
import { useFrame } from '@react-three/fiber';
import { useKeyboardControls, useGLTF } from '@react-three/drei';
import { usePlayerStore } from '@/stores/playerStore';
import { useGameStore } from '@/stores/gameStore';
import { Controls } from '../Game/Game';
import * as THREE from 'three';

// 玩家角色模型组件 - 使用绿条纹少年
function PlayerModel({ isMoving = false }: { isMoving?: boolean }) {
  const groupRef = useRef<THREE.Group>(null);
  const { scene } = useGLTF('/models/characters/绿条纹少年3d模型.glb');
  
  // 克隆场景
  const clonedScene = scene.clone();
  
  // 设置阴影
  clonedScene.traverse((child) => {
    if (child instanceof THREE.Mesh) {
      child.castShadow = true;
      child.receiveShadow = true;
    }
  });
  
  // 行走和呼吸动画
  useFrame((state) => {
    if (groupRef.current) {
      if (isMoving) {
        // 行走时上下浮动
        groupRef.current.position.y = Math.sin(state.clock.elapsedTime * 10) * 0.06;
        // 轻微左右摇摆
        groupRef.current.rotation.z = Math.sin(state.clock.elapsedTime * 10) * 0.03;
      } else {
        // 静止时轻微呼吸效果
        groupRef.current.position.y = Math.sin(state.clock.elapsedTime * 1.5) * 0.015;
        groupRef.current.rotation.z = 0;
      }
    }
  });
  
  // 模型缩放 - 适配5-6头身卡通人物比例（约1.5-1.8米高度）
  // 根据实际模型大小调整，使角色在场景中高度约1.5米
  const MODEL_SCALE = 3.0;
  // Y轴偏移 - 将模型抬起使脚底接触地面
  const MODEL_Y_OFFSET = 1.4;
  
  return (
    <group ref={groupRef}>
      {/* 模型需要额外旋转180度以修正默认朝向 */}
      <primitive 
        object={clonedScene} 
        scale={MODEL_SCALE} 
        position={[0, MODEL_Y_OFFSET, 0]} 
        rotation={[0, Math.PI, 0]}
      />
    </group>
  );
}

// 加载占位
function LoadingPlaceholder() {
  return (
    <mesh>
      <capsuleGeometry args={[0.3, 0.8, 8, 16]} />
      <meshStandardMaterial color="#4CAF50" />
    </mesh>
  );
}

export function Player() {
  const meshRef = useRef<THREE.Group>(null);
  const [, getKeys] = useKeyboardControls<Controls>();
  
  const { 
    position, 
    setPosition, 
    targetPosition, 
    setTargetPosition,
    rotation,
    setRotation,
    speed,
    isMoving,
    setIsMoving 
  } = usePlayerStore();
  
  const mode = useGameStore((state) => state.mode);
  
  useFrame((_, delta) => {
    if (!meshRef.current) return;
    
    // 在非探索模式下禁用移动
    if (mode !== 'explore') {
      setIsMoving(false);
      return;
    }
    
    const keys = getKeys();
    let moveX = 0;
    let moveZ = 0;
    
    // 键盘控制
    if (keys.forward) moveZ -= 1;
    if (keys.backward) moveZ += 1;
    if (keys.left) moveX -= 1;
    if (keys.right) moveX += 1;
    
    const hasKeyboardInput = moveX !== 0 || moveZ !== 0;
    
    // 如果有键盘输入，取消点击目标
    if (hasKeyboardInput && targetPosition) {
      setTargetPosition(null);
    }
    
    // 点击移动
    if (targetPosition && !hasKeyboardInput) {
      const dx = targetPosition[0] - position[0];
      const dz = targetPosition[2] - position[2];
      const distance = Math.sqrt(dx * dx + dz * dz);
      
      if (distance > 0.2) {
        moveX = dx / distance;
        moveZ = dz / distance;
      } else {
        setTargetPosition(null);
      }
    }
    
    // 应用移动
    if (moveX !== 0 || moveZ !== 0) {
      // 归一化
      const length = Math.sqrt(moveX * moveX + moveZ * moveZ);
      moveX /= length;
      moveZ /= length;
      
      // 计算新位置
      const newX = position[0] + moveX * speed * delta;
      const newZ = position[2] + moveZ * speed * delta;
      
      // 边界限制
      const clampedX = Math.max(-18, Math.min(18, newX));
      const clampedZ = Math.max(-6, Math.min(10, newZ));
      
      setPosition([clampedX, 0, clampedZ]);
      
      // 更新朝向
      const targetRotation = Math.atan2(moveX, moveZ);
      setRotation(targetRotation);
      
      setIsMoving(true);
    } else {
      setIsMoving(false);
    }
    
    // 更新mesh位置和旋转
    meshRef.current.position.set(position[0], position[1], position[2]);
    meshRef.current.rotation.y = THREE.MathUtils.lerp(
      meshRef.current.rotation.y,
      rotation,
      0.1
    );
  });
  
  return (
    <group ref={meshRef} position={[position[0], position[1], position[2]]}>
      <Suspense fallback={<LoadingPlaceholder />}>
        <PlayerModel isMoving={isMoving} />
      </Suspense>
      
      {/* 玩家脚下的指示器 */}
      <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.3, 0.4, 32]} />
        <meshBasicMaterial color="#4CAF50" transparent opacity={0.6} />
      </mesh>
    </group>
  );
}

// 预加载玩家模型
useGLTF.preload('/models/characters/绿条纹少年3d模型.glb');
