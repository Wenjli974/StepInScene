import { useState, Suspense } from 'react';
import { Html, useGLTF } from '@react-three/drei';
import { useGameStore } from '@/stores/gameStore';
import * as THREE from 'three';

interface VehicleWrapperProps {
  position: [number, number, number];
  rotation?: number;
  wordId: string;
  wordEn: string;
  wordCn: string;
  emoji: string;
  children: React.ReactNode;
}

function VehicleWrapper({ 
  position, 
  rotation = 0, 
  wordId, 
  wordEn, 
  wordCn, 
  emoji, 
  children 
}: VehicleWrapperProps) {
  const [hovered, setHovered] = useState(false);
  const showWordCard = useGameStore((state) => state.showWordCard);
  
  const handleClick = () => {
    showWordCard(wordId);
  };
  
  return (
    <group 
      position={position} 
      rotation={[0, rotation, 0]}
      onClick={handleClick}
      onPointerOver={() => setHovered(true)}
      onPointerOut={() => setHovered(false)}
    >
      <Suspense fallback={<LoadingBox />}>
        {children}
      </Suspense>
      
      {/* 悬浮标签 */}
      {hovered && (
        <Html position={[0, 2.5, 0]} center>
          <div 
            className="bg-gradient-to-br from-yellow-100 to-orange-100 border-4 border-yellow-400 rounded-2xl p-4 text-center cursor-pointer shadow-xl transform hover:scale-105 transition-transform"
            onClick={handleClick}
          >
            <div className="text-3xl mb-2">{emoji}</div>
            <div className="font-bold text-xl text-gray-800">{wordEn}</div>
            <div className="text-gray-600">{wordCn}</div>
            <div className="text-xs text-game-primary mt-1">点击学习 →</div>
          </div>
        </Html>
      )}
    </group>
  );
}

// 加载中的占位方块
function LoadingBox() {
  return (
    <mesh>
      <boxGeometry args={[1, 0.5, 2]} />
      <meshStandardMaterial color="#888" wireframe />
    </mesh>
  );
}

// GLTF模型组件
function GLTFModel({ 
  path, 
  scale = 1, 
  position = [0, 0, 0] as [number, number, number],
  rotation = [0, 0, 0] as [number, number, number]
}: { 
  path: string; 
  scale?: number;
  position?: [number, number, number];
  rotation?: [number, number, number];
}) {
  const { scene } = useGLTF(path);
  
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
    <primitive 
      object={clonedScene} 
      scale={scale} 
      position={position}
      rotation={rotation}
    />
  );
}

// 预加载模型
useGLTF.preload('/models/vehicles/taxi.glb');
useGLTF.preload('/models/vehicles/ambulance.glb');
useGLTF.preload('/models/vehicles/sedan.glb');
useGLTF.preload('/models/vehicles/sedan-sports.glb');
useGLTF.preload('/models/vehicles/police.glb');

export function VehicleManager() {
  return (
    <>
      {/* 出租车 - 使用真实模型 */}
      <VehicleWrapper 
        position={[-8, 0, 8]} 
        rotation={0}
        wordId="taxi"
        wordEn="Taxi"
        wordCn="出租车"
        emoji="🚕"
      >
        <GLTFModel path="/models/vehicles/taxi.glb" scale={1.2} position={[0, 0, 0]} />
      </VehicleWrapper>
      
      {/* 救护车 - 使用真实模型 */}
      <VehicleWrapper 
        position={[6, 0, 8]} 
        rotation={Math.PI}
        wordId="ambulance"
        wordEn="Ambulance"
        wordCn="救护车"
        emoji="🚑"
      >
        <GLTFModel path="/models/vehicles/ambulance.glb" scale={1.2} position={[0, 0, 0]} />
      </VehicleWrapper>
      
      {/* 普通汽车 - 模拟交通 */}
      <VehicleWrapper 
        position={[-4, 0, 8]} 
        rotation={0}
        wordId="traffic"
        wordEn="Traffic"
        wordCn="交通"
        emoji="🚗"
      >
        <GLTFModel path="/models/vehicles/sedan.glb" scale={1.2} position={[0, 0, 0]} />
      </VehicleWrapper>
      
      <VehicleWrapper 
        position={[0, 0, 8]} 
        rotation={0}
        wordId="traffic"
        wordEn="Traffic"
        wordCn="交通"
        emoji="🚗"
      >
        <GLTFModel path="/models/vehicles/sedan-sports.glb" scale={1.2} position={[0, 0, 0]} />
      </VehicleWrapper>
      
      <VehicleWrapper 
        position={[10, 0, 8]} 
        rotation={Math.PI}
        wordId="traffic"
        wordEn="Traffic"
        wordCn="交通"
        emoji="🚗"
      >
        <GLTFModel path="/models/vehicles/police.glb" scale={1.2} position={[0, 0, 0]} />
      </VehicleWrapper>
      
      {/* 自行车 - 暂时用程序化模型 (没有自行车GLB) */}
      <VehicleWrapper 
        position={[14, 0, 5]} 
        rotation={-Math.PI / 4}
        wordId="bicycle"
        wordEn="Bicycle"
        wordCn="自行车"
        emoji="🚲"
      >
        <BicycleModel />
      </VehicleWrapper>
      
      {/* 火车 - 使用卡车模型代替 */}
      <VehicleWrapper 
        position={[0, 0.15, -8]} 
        rotation={Math.PI / 2}
        wordId="railway"
        wordEn="Railway / Train"
        wordCn="铁路 / 火车"
        emoji="🚂"
      >
        <TrainComposition />
      </VehicleWrapper>
    </>
  );
}

// 火车组合（用多个车厢模拟）
function TrainComposition() {
  return (
    <group>
      {/* 火车头 - 用消防车模型 */}
      <GLTFModel 
        path="/models/vehicles/firetruck.glb" 
        scale={1.5} 
        position={[4, 0, 0]} 
      />
      
      {/* 车厢1 - 红色卡车 */}
      <GLTFModel 
        path="/models/vehicles/truck-flat.glb" 
        scale={1.3} 
        position={[0, 0, 0]} 
      />
      
      {/* 车厢2 - 红色卡车 */}
      <GLTFModel 
        path="/models/vehicles/truck-flat.glb" 
        scale={1.3} 
        position={[-4, 0, 0]} 
      />
    </group>
  );
}

// 保留自行车程序化模型（因为没有自行车GLB）
function BicycleModel() {
  return (
    <group scale={1.2}>
      {/* 前轮 */}
      <group position={[0.5, 0.35, 0]}>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.35, 0.03, 16, 32]} />
          <meshToonMaterial color="#1A1A1A" />
        </mesh>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.05, 0.05, 0.05, 16]} />
          <meshToonMaterial color="#888" />
        </mesh>
      </group>
      
      {/* 后轮 */}
      <group position={[-0.5, 0.35, 0]}>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.35, 0.03, 16, 32]} />
          <meshToonMaterial color="#1A1A1A" />
        </mesh>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.05, 0.05, 0.05, 16]} />
          <meshToonMaterial color="#888" />
        </mesh>
      </group>
      
      {/* 车架 */}
      <mesh position={[0, 0.5, 0]} rotation={[0, 0, 0.15]}>
        <boxGeometry args={[0.9, 0.04, 0.04]} />
        <meshToonMaterial color="#E53935" />
      </mesh>
      <mesh position={[-0.15, 0.38, 0]} rotation={[0, 0, -0.2]}>
        <boxGeometry args={[0.7, 0.03, 0.03]} />
        <meshToonMaterial color="#E53935" />
      </mesh>
      
      {/* 座椅 */}
      <mesh position={[-0.22, 0.82, 0]} castShadow>
        <boxGeometry args={[0.2, 0.04, 0.12]} />
        <meshToonMaterial color="#5D4037" />
      </mesh>
      
      {/* 车把 */}
      <mesh position={[0.48, 0.85, 0]}>
        <boxGeometry args={[0.03, 0.15, 0.03]} />
        <meshToonMaterial color="#E53935" />
      </mesh>
      <mesh position={[0.48, 0.92, 0]}>
        <boxGeometry args={[0.03, 0.03, 0.45]} />
        <meshToonMaterial color="#333" />
      </mesh>
    </group>
  );
}

// 预加载更多模型
useGLTF.preload('/models/vehicles/firetruck.glb');
useGLTF.preload('/models/vehicles/truck-flat.glb');
