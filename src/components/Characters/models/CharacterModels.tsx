import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import { useRef, useEffect } from 'react';
import { useFrame } from '@react-three/fiber';

interface CharacterModelProps {
  scale?: number;
  position?: [number, number, number];
  rotation?: [number, number, number];
  isWalking?: boolean;
  isTalking?: boolean;
  color?: string;
}

// 通用GLTF角色组件
export function GLTFCharacterModel({ 
  modelPath,
  scale = 1, 
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  isWalking = false,
  isTalking = false,
}: CharacterModelProps & { modelPath: string }) {
  const groupRef = useRef<THREE.Group>(null);
  const { scene } = useGLTF(modelPath);
  
  // 克隆场景
  const clonedScene = scene.clone();
  
  // 设置阴影
  clonedScene.traverse((child) => {
    if (child instanceof THREE.Mesh) {
      child.castShadow = true;
      child.receiveShadow = true;
    }
  });
  
  // 简单的动画 - 行走时上下浮动，说话时轻微摇摆
  useFrame((state) => {
    if (groupRef.current) {
      if (isWalking) {
        groupRef.current.position.y = position[1] + Math.sin(state.clock.elapsedTime * 8) * 0.05;
      } else if (isTalking) {
        groupRef.current.rotation.y = rotation[1] + Math.sin(state.clock.elapsedTime * 3) * 0.1;
      } else {
        // 静止时轻微呼吸效果
        groupRef.current.position.y = position[1] + Math.sin(state.clock.elapsedTime * 1.5) * 0.02;
      }
    }
  });
  
  return (
    <group ref={groupRef} position={position} rotation={rotation}>
      <primitive object={clonedScene} scale={scale} />
    </group>
  );
}

// Anne - 作为普通NPC (女性角色)
export function AnneModel(props: CharacterModelProps) {
  return (
    <GLTFCharacterModel 
      modelPath="/models/characters/Characters_Anne.gltf"
      scale={props.scale ?? 1}
      position={props.position}
      rotation={props.rotation}
      isWalking={props.isWalking}
      isTalking={props.isTalking}
    />
  );
}

// Henry - 作为普通NPC (男性角色)
export function HenryModel(props: CharacterModelProps) {
  return (
    <GLTFCharacterModel 
      modelPath="/models/characters/Characters_Henry.gltf"
      scale={props.scale ?? 1}
      position={props.position}
      rotation={props.rotation}
      isWalking={props.isWalking}
      isTalking={props.isTalking}
    />
  );
}

// Captain Barbarossa - 作为特殊NPC (船长)
export function CaptainModel(props: CharacterModelProps) {
  return (
    <GLTFCharacterModel 
      modelPath="/models/characters/Characters_Captain_Barbarossa.gltf"
      scale={props.scale ?? 1}
      position={props.position}
      rotation={props.rotation}
      isWalking={props.isWalking}
      isTalking={props.isTalking}
    />
  );
}

// Mako - 作为普通NPC
export function MakoModel(props: CharacterModelProps) {
  return (
    <GLTFCharacterModel 
      modelPath="/models/characters/Characters_Mako.gltf"
      scale={props.scale ?? 1}
      position={props.position}
      rotation={props.rotation}
      isWalking={props.isWalking}
      isTalking={props.isTalking}
    />
  );
}

// Sharky - 作为有趣的NPC
export function SharkyModel(props: CharacterModelProps) {
  return (
    <GLTFCharacterModel 
      modelPath="/models/characters/Characters_Sharky.gltf"
      scale={props.scale ?? 1}
      position={props.position}
      rotation={props.rotation}
      isWalking={props.isWalking}
      isTalking={props.isTalking}
    />
  );
}

// 骷髅 - 作为特殊NPC
export function SkeletonModel(props: CharacterModelProps) {
  return (
    <GLTFCharacterModel 
      modelPath="/models/characters/Characters_Skeleton.gltf"
      scale={props.scale ?? 1}
      position={props.position}
      rotation={props.rotation}
      isWalking={props.isWalking}
      isTalking={props.isTalking}
    />
  );
}

// 根据NPC类型获取对应模型
export function getNPCModelByType(type: string) {
  switch (type) {
    case 'police':
      return CaptainModel;  // 用船长代替警察
    case 'clown':
      return SharkyModel;   // 用Sharky代替小丑
    case 'tourist':
      return AnneModel;     // 用Anne代替游客
    case 'conductor':
      return HenryModel;    // 用Henry代替列车员
    case 'captain':
      return CaptainModel;
    case 'skeleton':
      return SkeletonModel;
    default:
      return MakoModel;     // 默认用Mako
  }
}

// 预加载所有角色模型
useGLTF.preload('/models/characters/Characters_Anne.gltf');
useGLTF.preload('/models/characters/Characters_Henry.gltf');
useGLTF.preload('/models/characters/Characters_Captain_Barbarossa.gltf');
useGLTF.preload('/models/characters/Characters_Mako.gltf');
useGLTF.preload('/models/characters/Characters_Sharky.gltf');
useGLTF.preload('/models/characters/Characters_Skeleton.gltf');
