import { useRef, useState, Suspense } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html, useGLTF } from '@react-three/drei';
import { usePlayerStore } from '@/stores/playerStore';
import { useGameStore } from '@/stores/gameStore';
import { NPCConfig } from '@/types';
import * as THREE from 'three';

interface NPCProps {
  config: NPCConfig;
}

// NPC模型映射 - 使用新的人物模型
const NPC_MODELS: Record<string, string> = {
  police: '/models/characters/高大男性3d模型.glb',          // 警察 - 高大男性
  clown: '/models/characters/紫色卷发三维模型.glb',         // 小丑 - 紫色卷发（有趣的外观）
  tourist: '/models/characters/黄色手提箱女生3d模型.glb',   // 游客 - 带手提箱的女生
  businessman: '/models/characters/胡须绅士3d模型.glb',     // 商人 - 绅士
  student: '/models/characters/3d+模型+人物.glb',           // 学生
  conductor: '/models/characters/胡须绅士3d模型.glb',       // 列车员 - 绅士
};

// 模型缩放比例 - 适配5-6头身卡通人物（根据实际模型大小调整）
const MODEL_SCALE = 3.0;
// Y轴偏移 - 将模型抬起使脚底接触地面
const MODEL_Y_OFFSET = 1.4;

// GLTF角色模型组件
function CharacterModel({ 
  modelPath, 
  scale = MODEL_SCALE,
  isTalking = false,
  hoverScale = 1.0
}: { 
  modelPath: string; 
  scale?: number;
  isTalking?: boolean;
  hoverScale?: number;
}) {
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
  
  // 呼吸和说话动画
  useFrame((state) => {
    if (groupRef.current) {
      if (isTalking) {
        groupRef.current.rotation.y = Math.sin(state.clock.elapsedTime * 3) * 0.08;
        groupRef.current.position.y = Math.sin(state.clock.elapsedTime * 6) * 0.015;
      } else {
        // 静止时轻微呼吸效果
        groupRef.current.position.y = Math.sin(state.clock.elapsedTime * 1.5) * 0.01;
      }
    }
  });
  
  const finalScale = scale * hoverScale;
  
  return (
    <group ref={groupRef}>
      {/* 模型需要额外旋转180度以修正默认朝向 */}
      <primitive 
        object={clonedScene} 
        scale={finalScale} 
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
      <capsuleGeometry args={[0.3, 1, 8, 16]} />
      <meshStandardMaterial color="#888" wireframe />
    </mesh>
  );
}

export function NPC({ config }: NPCProps) {
  const meshRef = useRef<THREE.Group>(null);
  const [isNearby, setIsNearby] = useState(false);
  const [hovered, setHovered] = useState(false);
  
  const playerPosition = usePlayerStore((state) => state.position);
  const setNearbyNPC = usePlayerStore((state) => state.setNearbyNPC);
  
  const { mode, setMode, setActiveNPC, setCurrentDialogue, completedNPCs } = useGameStore();
  
  const isCompleted = completedNPCs.includes(config.id);
  
  // 获取模型路径
  const modelPath = NPC_MODELS[config.modelType] || NPC_MODELS.police;
  
  // 检测玩家距离
  useFrame(() => {
    if (!meshRef.current) return;
    
    const dx = playerPosition[0] - config.position[0];
    const dz = playerPosition[2] - config.position[2];
    const distance = Math.sqrt(dx * dx + dz * dz);
    
    const nearby = distance < 3;
    
    if (nearby !== isNearby) {
      setIsNearby(nearby);
      if (nearby) {
        setNearbyNPC(config.id);
      } else if (usePlayerStore.getState().nearbyNPCId === config.id) {
        setNearbyNPC(null);
      }
    }
    
    // NPC看向玩家（当靠近时）
    if (nearby && meshRef.current) {
      const angle = Math.atan2(dx, dz);
      meshRef.current.rotation.y = THREE.MathUtils.lerp(
        meshRef.current.rotation.y,
        angle,
        0.05
      );
    }
  });
  
  // 点击NPC开始对话
  const handleClick = () => {
    if (mode !== 'explore' || !isNearby) return;
    
    setActiveNPC(config.id);
    setCurrentDialogue(config.dialogues[0]?.id || null);
    
    // 根据NPC类型设置模式
    if (config.interactionType === 'dialogue') {
      setMode('dialogue');
    } else if (config.interactionType === 'fillblank') {
      setMode('fillblank');
    } else if (config.interactionType === 'guessword') {
      setMode('guessword');
    }
  };
  
  const isTalking = mode === 'dialogue' && useGameStore.getState().activeNPCId === config.id;
  
  return (
    <group
      ref={meshRef}
      position={config.position}
      rotation={[0, (config.rotation * Math.PI) / 180, 0]}
      onClick={handleClick}
      onPointerOver={() => setHovered(true)}
      onPointerOut={() => setHovered(false)}
    >
      {/* NPC模型 */}
      <Suspense fallback={<LoadingPlaceholder />}>
        <CharacterModel 
          modelPath={modelPath} 
          hoverScale={hovered && isNearby ? 1.05 : 1} 
          isTalking={isTalking}
        />
      </Suspense>
      
      {/* 交互提示 */}
      {isNearby && mode === 'explore' && (
        <Html position={[0, 2.2, 0]} center>
          <div 
            className="px-4 py-2 bg-game-primary text-white rounded-full text-sm font-bold cursor-pointer shadow-lg animate-bounce-slow whitespace-nowrap"
            onClick={handleClick}
          >
            💬 点击对话
          </div>
        </Html>
      )}
      
      {/* 名字标签 */}
      <Html position={[0, 1.9, 0]} center>
        <div className={`
          px-3 py-1.5 rounded-xl text-sm font-bold whitespace-nowrap shadow-md
          ${isCompleted 
            ? 'bg-gradient-to-r from-green-400 to-green-500 text-white' 
            : 'bg-white/95 text-gray-700 border-2 border-gray-200'}
          ${isNearby ? 'scale-110 ring-2 ring-game-primary ring-opacity-50' : 'scale-100'}
          transition-all duration-300
        `}>
          {isCompleted && '✓ '}{config.nameCn}
        </div>
      </Html>
      
      {/* 完成标记光环 */}
      {isCompleted && (
        <mesh position={[0, 0.05, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.5, 0.6, 32]} />
          <meshBasicMaterial color="#4CAF50" transparent opacity={0.5} />
        </mesh>
      )}
    </group>
  );
}

// 预加载所有NPC模型
const uniqueModels = [...new Set(Object.values(NPC_MODELS))];
uniqueModels.forEach(path => {
  useGLTF.preload(path);
});
