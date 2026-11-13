import { useRef, useEffect, Suspense } from 'react';
import { useFrame } from '@react-three/fiber';
import { useGLTF, useAnimations } from '@react-three/drei';
import * as THREE from 'three';

interface GLTFCharacterProps {
  modelPath: string;
  scale?: number;
  position?: [number, number, number];
  rotation?: number;
  animationName?: string;
  fallback?: React.ReactNode;
}

// GLTF模型加载组件
export function GLTFCharacter({ 
  modelPath, 
  scale = 1, 
  position = [0, 0, 0],
  rotation = 0,
  animationName,
  fallback
}: GLTFCharacterProps) {
  return (
    <Suspense fallback={fallback || <FallbackModel />}>
      <GLTFModel 
        modelPath={modelPath} 
        scale={scale} 
        position={position}
        rotation={rotation}
        animationName={animationName}
      />
    </Suspense>
  );
}

function GLTFModel({ 
  modelPath, 
  scale, 
  position, 
  rotation,
  animationName 
}: Omit<GLTFCharacterProps, 'fallback'>) {
  const group = useRef<THREE.Group>(null);
  const { scene, animations } = useGLTF(modelPath);
  const { actions, names } = useAnimations(animations, group);
  
  // 播放动画
  useEffect(() => {
    if (animationName && actions[animationName]) {
      actions[animationName]?.reset().fadeIn(0.5).play();
    } else if (names.length > 0 && actions[names[0]]) {
      // 默认播放第一个动画
      actions[names[0]]?.reset().fadeIn(0.5).play();
    }
    
    return () => {
      Object.values(actions).forEach(action => action?.fadeOut(0.5));
    };
  }, [actions, names, animationName]);
  
  // 克隆场景以避免多实例问题
  const clonedScene = scene.clone();
  
  // 设置阴影
  clonedScene.traverse((child) => {
    if (child instanceof THREE.Mesh) {
      child.castShadow = true;
      child.receiveShadow = true;
    }
  });
  
  return (
    <group ref={group} position={position} rotation={[0, rotation, 0]} scale={scale}>
      <primitive object={clonedScene} />
    </group>
  );
}

// 加载中的占位模型
function FallbackModel() {
  const meshRef = useRef<THREE.Mesh>(null);
  
  useFrame((state) => {
    if (meshRef.current) {
      meshRef.current.rotation.y = state.clock.elapsedTime;
    }
  });
  
  return (
    <mesh ref={meshRef}>
      <boxGeometry args={[0.5, 1, 0.5]} />
      <meshStandardMaterial color="#888" wireframe />
    </mesh>
  );
}

// 预加载模型
export function preloadModels(paths: string[]) {
  paths.forEach(path => {
    useGLTF.preload(path);
  });
}
