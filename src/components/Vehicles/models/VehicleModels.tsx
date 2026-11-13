import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

// ==================== 出租车模型 ====================
export function TaxiModel({ scale = 1 }: { scale?: number }) {
  return (
    <group scale={scale}>
      {/* 车身底盘 */}
      <mesh position={[0, 0.15, 0]} castShadow>
        <boxGeometry args={[2.2, 0.15, 1]} />
        <meshToonMaterial color="#1A1A1A" />
      </mesh>
      
      {/* 车身主体 */}
      <mesh position={[0, 0.45, 0]} castShadow>
        <boxGeometry args={[2, 0.4, 0.95]} />
        <meshToonMaterial color="#FFC107" />
      </mesh>
      
      {/* 车身弧形顶部 */}
      <mesh position={[0, 0.65, 0]} castShadow>
        <boxGeometry args={[1.8, 0.1, 0.9]} />
        <meshToonMaterial color="#FFC107" />
      </mesh>
      
      {/* 车顶 */}
      <mesh position={[0, 0.85, 0]} castShadow>
        <boxGeometry args={[1.1, 0.35, 0.85]} />
        <meshToonMaterial color="#FFC107" />
      </mesh>
      
      {/* 车窗 - 前 */}
      <mesh position={[0.65, 0.75, 0]} rotation={[0, 0, 0.25]} castShadow>
        <boxGeometry args={[0.4, 0.35, 0.8]} />
        <meshToonMaterial color="#87CEEB" transparent opacity={0.7} />
      </mesh>
      
      {/* 车窗 - 后 */}
      <mesh position={[-0.65, 0.75, 0]} rotation={[0, 0, -0.25]} castShadow>
        <boxGeometry args={[0.4, 0.35, 0.8]} />
        <meshToonMaterial color="#87CEEB" transparent opacity={0.7} />
      </mesh>
      
      {/* 车窗 - 侧面 */}
      <mesh position={[0, 0.85, 0.44]}>
        <boxGeometry args={[0.95, 0.25, 0.02]} />
        <meshToonMaterial color="#87CEEB" transparent opacity={0.7} />
      </mesh>
      <mesh position={[0, 0.85, -0.44]}>
        <boxGeometry args={[0.95, 0.25, 0.02]} />
        <meshToonMaterial color="#87CEEB" transparent opacity={0.7} />
      </mesh>
      
      {/* 前大灯 */}
      <mesh position={[1.0, 0.4, 0.3]}>
        <sphereGeometry args={[0.08, 16, 16]} />
        <meshStandardMaterial color="#FFFFFF" emissive="#FFFF00" emissiveIntensity={0.3} />
      </mesh>
      <mesh position={[1.0, 0.4, -0.3]}>
        <sphereGeometry args={[0.08, 16, 16]} />
        <meshStandardMaterial color="#FFFFFF" emissive="#FFFF00" emissiveIntensity={0.3} />
      </mesh>
      
      {/* 后尾灯 */}
      <mesh position={[-1.0, 0.4, 0.35]}>
        <boxGeometry args={[0.05, 0.1, 0.15]} />
        <meshStandardMaterial color="#FF0000" emissive="#FF0000" emissiveIntensity={0.3} />
      </mesh>
      <mesh position={[-1.0, 0.4, -0.35]}>
        <boxGeometry args={[0.05, 0.1, 0.15]} />
        <meshStandardMaterial color="#FF0000" emissive="#FF0000" emissiveIntensity={0.3} />
      </mesh>
      
      {/* TAXI 灯箱 */}
      <group position={[0, 1.1, 0]}>
        <mesh castShadow>
          <boxGeometry args={[0.4, 0.15, 0.2]} />
          <meshToonMaterial color="#1A1A1A" />
        </mesh>
        <mesh position={[0, 0, 0.11]}>
          <boxGeometry args={[0.35, 0.1, 0.01]} />
          <meshStandardMaterial color="#FFEB3B" emissive="#FFEB3B" emissiveIntensity={0.5} />
        </mesh>
      </group>
      
      {/* 车门线 */}
      <mesh position={[0.3, 0.45, 0.48]}>
        <boxGeometry args={[0.02, 0.35, 0.01]} />
        <meshToonMaterial color="#E6A800" />
      </mesh>
      <mesh position={[-0.3, 0.45, 0.48]}>
        <boxGeometry args={[0.02, 0.35, 0.01]} />
        <meshToonMaterial color="#E6A800" />
      </mesh>
      
      {/* 门把手 */}
      <mesh position={[0.15, 0.45, 0.49]}>
        <boxGeometry args={[0.08, 0.03, 0.02]} />
        <meshToonMaterial color="#333" />
      </mesh>
      <mesh position={[-0.45, 0.45, 0.49]}>
        <boxGeometry args={[0.08, 0.03, 0.02]} />
        <meshToonMaterial color="#333" />
      </mesh>
      
      {/* 车轮 */}
      <Wheel position={[0.7, 0.15, 0.5]} />
      <Wheel position={[0.7, 0.15, -0.5]} />
      <Wheel position={[-0.7, 0.15, 0.5]} />
      <Wheel position={[-0.7, 0.15, -0.5]} />
      
      {/* 保险杠 */}
      <mesh position={[1.05, 0.25, 0]} castShadow>
        <boxGeometry args={[0.1, 0.12, 0.9]} />
        <meshToonMaterial color="#333" />
      </mesh>
      <mesh position={[-1.05, 0.25, 0]} castShadow>
        <boxGeometry args={[0.1, 0.12, 0.9]} />
        <meshToonMaterial color="#333" />
      </mesh>
    </group>
  );
}

// ==================== 救护车模型 ====================
export function AmbulanceModel({ scale = 1 }: { scale?: number }) {
  const lightRef = useRef<THREE.Mesh>(null);
  const lightRef2 = useRef<THREE.Mesh>(null);
  
  useFrame((state) => {
    if (lightRef.current && lightRef2.current) {
      const flash = Math.sin(state.clock.elapsedTime * 8);
      (lightRef.current.material as THREE.MeshStandardMaterial).emissiveIntensity = flash > 0 ? 1 : 0.1;
      (lightRef2.current.material as THREE.MeshStandardMaterial).emissiveIntensity = flash > 0 ? 0.1 : 1;
    }
  });
  
  return (
    <group scale={scale}>
      {/* 底盘 */}
      <mesh position={[0, 0.18, 0]} castShadow>
        <boxGeometry args={[2.8, 0.15, 1.1]} />
        <meshToonMaterial color="#1A1A1A" />
      </mesh>
      
      {/* 车身主体 */}
      <mesh position={[0, 0.6, 0]} castShadow>
        <boxGeometry args={[2.6, 0.7, 1.05]} />
        <meshToonMaterial color="#FFFFFF" />
      </mesh>
      
      {/* 驾驶室 */}
      <mesh position={[0.95, 0.95, 0]} castShadow>
        <boxGeometry args={[0.7, 0.35, 1]} />
        <meshToonMaterial color="#FFFFFF" />
      </mesh>
      
      {/* 驾驶室挡风玻璃 */}
      <mesh position={[1.25, 0.85, 0]} rotation={[0, 0, 0.2]}>
        <boxGeometry args={[0.3, 0.4, 0.95]} />
        <meshToonMaterial color="#87CEEB" transparent opacity={0.7} />
      </mesh>
      
      {/* 侧面车窗 */}
      <mesh position={[0.95, 0.95, 0.51]}>
        <boxGeometry args={[0.5, 0.25, 0.02]} />
        <meshToonMaterial color="#87CEEB" transparent opacity={0.7} />
      </mesh>
      
      {/* 红色条纹 */}
      <mesh position={[0, 0.6, 0.53]}>
        <boxGeometry args={[2.5, 0.15, 0.01]} />
        <meshToonMaterial color="#E53935" />
      </mesh>
      <mesh position={[0, 0.6, -0.53]}>
        <boxGeometry args={[2.5, 0.15, 0.01]} />
        <meshToonMaterial color="#E53935" />
      </mesh>
      
      {/* 十字标志 */}
      <group position={[-0.6, 0.65, 0.54]}>
        <mesh>
          <boxGeometry args={[0.05, 0.3, 0.01]} />
          <meshToonMaterial color="#E53935" />
        </mesh>
        <mesh>
          <boxGeometry args={[0.3, 0.05, 0.01]} />
          <meshToonMaterial color="#E53935" />
        </mesh>
      </group>
      
      {/* 警示灯 */}
      <group position={[0.3, 1.0, 0]}>
        <mesh castShadow>
          <boxGeometry args={[0.5, 0.1, 0.3]} />
          <meshToonMaterial color="#333" />
        </mesh>
        <mesh ref={lightRef} position={[-0.12, 0.08, 0]}>
          <boxGeometry args={[0.15, 0.08, 0.25]} />
          <meshStandardMaterial color="#E53935" emissive="#FF0000" emissiveIntensity={1} />
        </mesh>
        <mesh ref={lightRef2} position={[0.12, 0.08, 0]}>
          <boxGeometry args={[0.15, 0.08, 0.25]} />
          <meshStandardMaterial color="#2196F3" emissive="#0000FF" emissiveIntensity={0.1} />
        </mesh>
      </group>
      
      {/* 前大灯 */}
      <mesh position={[1.3, 0.5, 0.35]}>
        <sphereGeometry args={[0.08, 16, 16]} />
        <meshStandardMaterial color="#FFFFFF" emissive="#FFFF00" emissiveIntensity={0.3} />
      </mesh>
      <mesh position={[1.3, 0.5, -0.35]}>
        <sphereGeometry args={[0.08, 16, 16]} />
        <meshStandardMaterial color="#FFFFFF" emissive="#FFFF00" emissiveIntensity={0.3} />
      </mesh>
      
      {/* 后门 */}
      <mesh position={[-1.25, 0.6, 0]}>
        <boxGeometry args={[0.08, 0.6, 0.9]} />
        <meshToonMaterial color="#F5F5F5" />
      </mesh>
      <mesh position={[-1.28, 0.6, 0.25]}>
        <boxGeometry args={[0.02, 0.4, 0.3]} />
        <meshToonMaterial color="#87CEEB" transparent opacity={0.6} />
      </mesh>
      <mesh position={[-1.28, 0.6, -0.25]}>
        <boxGeometry args={[0.02, 0.4, 0.3]} />
        <meshToonMaterial color="#87CEEB" transparent opacity={0.6} />
      </mesh>
      
      {/* 车轮 */}
      <Wheel position={[0.9, 0.18, 0.55]} size={0.18} />
      <Wheel position={[0.9, 0.18, -0.55]} size={0.18} />
      <Wheel position={[-0.8, 0.18, 0.55]} size={0.18} />
      <Wheel position={[-0.8, 0.18, -0.55]} size={0.18} />
    </group>
  );
}

// ==================== 自行车模型 ====================
export function BicycleModel({ scale = 1 }: { scale?: number }) {
  const wheelRef1 = useRef<THREE.Group>(null);
  const wheelRef2 = useRef<THREE.Group>(null);
  
  return (
    <group scale={scale}>
      {/* 前轮 */}
      <group ref={wheelRef1} position={[0.5, 0.35, 0]}>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.35, 0.03, 16, 32]} />
          <meshToonMaterial color="#1A1A1A" />
        </mesh>
        {/* 辐条 */}
        {[...Array(8)].map((_, i) => (
          <mesh key={i} rotation={[Math.PI / 2, 0, (i / 8) * Math.PI * 2]}>
            <boxGeometry args={[0.02, 0.01, 0.65]} />
            <meshToonMaterial color="#888" />
          </mesh>
        ))}
        {/* 轮毂 */}
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.05, 0.05, 0.05, 16]} />
          <meshToonMaterial color="#888" />
        </mesh>
      </group>
      
      {/* 后轮 */}
      <group ref={wheelRef2} position={[-0.5, 0.35, 0]}>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.35, 0.03, 16, 32]} />
          <meshToonMaterial color="#1A1A1A" />
        </mesh>
        {[...Array(8)].map((_, i) => (
          <mesh key={i} rotation={[Math.PI / 2, 0, (i / 8) * Math.PI * 2]}>
            <boxGeometry args={[0.02, 0.01, 0.65]} />
            <meshToonMaterial color="#888" />
          </mesh>
        ))}
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.05, 0.05, 0.05, 16]} />
          <meshToonMaterial color="#888" />
        </mesh>
      </group>
      
      {/* 车架 - 主梁 */}
      <mesh position={[0, 0.5, 0]} rotation={[0, 0, 0.15]}>
        <boxGeometry args={[0.9, 0.04, 0.04]} />
        <meshToonMaterial color="#E53935" />
      </mesh>
      
      {/* 车架 - 下梁 */}
      <mesh position={[-0.15, 0.38, 0]} rotation={[0, 0, -0.2]}>
        <boxGeometry args={[0.7, 0.03, 0.03]} />
        <meshToonMaterial color="#E53935" />
      </mesh>
      
      {/* 车架 - 座管 */}
      <mesh position={[-0.25, 0.6, 0]} rotation={[0, 0, -0.15]}>
        <boxGeometry args={[0.03, 0.4, 0.03]} />
        <meshToonMaterial color="#E53935" />
      </mesh>
      
      {/* 前叉 */}
      <mesh position={[0.5, 0.55, 0]} rotation={[0, 0, 0.1]}>
        <boxGeometry args={[0.03, 0.4, 0.03]} />
        <meshToonMaterial color="#E53935" />
      </mesh>
      
      {/* 后叉 */}
      <mesh position={[-0.35, 0.4, 0.03]} rotation={[0, 0.1, -0.3]}>
        <boxGeometry args={[0.03, 0.35, 0.03]} />
        <meshToonMaterial color="#E53935" />
      </mesh>
      <mesh position={[-0.35, 0.4, -0.03]} rotation={[0, -0.1, -0.3]}>
        <boxGeometry args={[0.03, 0.35, 0.03]} />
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
      {/* 把手 */}
      <mesh position={[0.48, 0.92, 0.22]}>
        <cylinderGeometry args={[0.025, 0.025, 0.08, 16]} />
        <meshToonMaterial color="#1A1A1A" />
      </mesh>
      <mesh position={[0.48, 0.92, -0.22]}>
        <cylinderGeometry args={[0.025, 0.025, 0.08, 16]} />
        <meshToonMaterial color="#1A1A1A" />
      </mesh>
      
      {/* 脚踏板 */}
      <mesh position={[0, 0.35, 0.12]} rotation={[Math.PI / 2, 0, 0]}>
        <boxGeometry args={[0.1, 0.04, 0.04]} />
        <meshToonMaterial color="#333" />
      </mesh>
      <mesh position={[0, 0.35, -0.12]} rotation={[Math.PI / 2, 0, 0]}>
        <boxGeometry args={[0.1, 0.04, 0.04]} />
        <meshToonMaterial color="#333" />
      </mesh>
      
      {/* 链条护罩 */}
      <mesh position={[-0.15, 0.35, 0.05]}>
        <boxGeometry args={[0.4, 0.08, 0.02]} />
        <meshToonMaterial color="#888" />
      </mesh>
      
      {/* 车篮 */}
      <group position={[0.55, 0.75, 0]}>
        <mesh castShadow>
          <boxGeometry args={[0.2, 0.15, 0.25]} />
          <meshToonMaterial color="#8D6E63" />
        </mesh>
      </group>
    </group>
  );
}

// ==================== 火车模型 ====================
export function TrainModel({ scale = 1 }: { scale?: number }) {
  const smokeRef = useRef<THREE.Mesh>(null);
  
  useFrame((state) => {
    if (smokeRef.current) {
      smokeRef.current.position.y = 0.5 + Math.sin(state.clock.elapsedTime * 2) * 0.1;
      smokeRef.current.scale.setScalar(0.8 + Math.sin(state.clock.elapsedTime * 3) * 0.2);
    }
  });
  
  return (
    <group scale={scale}>
      {/* 火车头 */}
      <group position={[5.5, 0, 0]}>
        {/* 锅炉 */}
        <mesh position={[0.5, 0.7, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
          <cylinderGeometry args={[0.5, 0.6, 2, 32]} />
          <meshToonMaterial color="#C62828" />
        </mesh>
        
        {/* 驾驶室 */}
        <mesh position={[-0.8, 0.9, 0]} castShadow>
          <boxGeometry args={[1.2, 0.9, 1.3]} />
          <meshToonMaterial color="#C62828" />
        </mesh>
        
        {/* 驾驶室车窗 */}
        <mesh position={[-0.8, 1.0, 0.66]}>
          <boxGeometry args={[0.9, 0.5, 0.02]} />
          <meshToonMaterial color="#87CEEB" transparent opacity={0.7} />
        </mesh>
        <mesh position={[-0.8, 1.0, -0.66]}>
          <boxGeometry args={[0.9, 0.5, 0.02]} />
          <meshToonMaterial color="#87CEEB" transparent opacity={0.7} />
        </mesh>
        <mesh position={[-1.35, 1.0, 0]}>
          <boxGeometry args={[0.02, 0.5, 0.8]} />
          <meshToonMaterial color="#87CEEB" transparent opacity={0.7} />
        </mesh>
        
        {/* 驾驶室屋顶 */}
        <mesh position={[-0.8, 1.4, 0]} castShadow>
          <boxGeometry args={[1.3, 0.1, 1.4]} />
          <meshToonMaterial color="#8B0000" />
        </mesh>
        
        {/* 烟囱 */}
        <mesh position={[1.0, 1.4, 0]} castShadow>
          <cylinderGeometry args={[0.15, 0.2, 0.6, 16]} />
          <meshToonMaterial color="#1A1A1A" />
        </mesh>
        <mesh position={[1.0, 1.75, 0]} castShadow>
          <cylinderGeometry args={[0.2, 0.15, 0.15, 16]} />
          <meshToonMaterial color="#1A1A1A" />
        </mesh>
        
        {/* 烟雾 */}
        <mesh ref={smokeRef} position={[1.0, 2.0, 0]}>
          <sphereGeometry args={[0.2, 16, 16]} />
          <meshToonMaterial color="#AAAAAA" transparent opacity={0.6} />
        </mesh>
        
        {/* 前灯 */}
        <mesh position={[1.5, 0.8, 0]}>
          <sphereGeometry args={[0.15, 16, 16]} />
          <meshStandardMaterial color="#FFEB3B" emissive="#FFEB3B" emissiveIntensity={0.5} />
        </mesh>
        
        {/* 底盘 */}
        <mesh position={[0, 0.2, 0]} castShadow>
          <boxGeometry args={[3.5, 0.2, 1.2]} />
          <meshToonMaterial color="#1A1A1A" />
        </mesh>
        
        {/* 装饰条 */}
        <mesh position={[0.5, 0.35, 0.55]}>
          <boxGeometry args={[2.5, 0.08, 0.02]} />
          <meshToonMaterial color="#FFD700" />
        </mesh>
        <mesh position={[0.5, 0.35, -0.55]}>
          <boxGeometry args={[2.5, 0.08, 0.02]} />
          <meshToonMaterial color="#FFD700" />
        </mesh>
        
        {/* 排障器 */}
        <mesh position={[1.6, 0.25, 0]} rotation={[0, 0, 0.3]} castShadow>
          <boxGeometry args={[0.4, 0.3, 1]} />
          <meshToonMaterial color="#333" />
        </mesh>
        
        {/* 车轮 */}
        <TrainWheel position={[1.0, 0.2, 0.65]} />
        <TrainWheel position={[1.0, 0.2, -0.65]} />
        <TrainWheel position={[0, 0.2, 0.65]} />
        <TrainWheel position={[0, 0.2, -0.65]} />
        <TrainWheel position={[-1.0, 0.2, 0.65]} />
        <TrainWheel position={[-1.0, 0.2, -0.65]} />
      </group>
      
      {/* 车厢 */}
      <TrainCarriage position={[1.5, 0, 0]} color="#1565C0" />
      <TrainCarriage position={[-2.5, 0, 0]} color="#2E7D32" />
      <TrainCarriage position={[-6.5, 0, 0]} color="#F57C00" />
    </group>
  );
}

// 火车车厢
function TrainCarriage({ position, color }: { position: [number, number, number]; color: string }) {
  return (
    <group position={position}>
      {/* 车身 */}
      <mesh position={[0, 0.7, 0]} castShadow>
        <boxGeometry args={[3.5, 0.9, 1.3]} />
        <meshToonMaterial color={color} />
      </mesh>
      
      {/* 屋顶 */}
      <mesh position={[0, 1.2, 0]} castShadow>
        <boxGeometry args={[3.6, 0.1, 1.35]} />
        <meshToonMaterial color={color} />
      </mesh>
      
      {/* 车窗 */}
      {[-1.2, 0, 1.2].map((x, i) => (
        <group key={i}>
          <mesh position={[x, 0.8, 0.66]}>
            <boxGeometry args={[0.6, 0.5, 0.02]} />
            <meshToonMaterial color="#87CEEB" transparent opacity={0.7} />
          </mesh>
          <mesh position={[x, 0.8, -0.66]}>
            <boxGeometry args={[0.6, 0.5, 0.02]} />
            <meshToonMaterial color="#87CEEB" transparent opacity={0.7} />
          </mesh>
        </group>
      ))}
      
      {/* 底盘 */}
      <mesh position={[0, 0.2, 0]} castShadow>
        <boxGeometry args={[3.6, 0.15, 1.1]} />
        <meshToonMaterial color="#1A1A1A" />
      </mesh>
      
      {/* 车轮 */}
      <TrainWheel position={[1.2, 0.2, 0.6]} />
      <TrainWheel position={[1.2, 0.2, -0.6]} />
      <TrainWheel position={[-1.2, 0.2, 0.6]} />
      <TrainWheel position={[-1.2, 0.2, -0.6]} />
      
      {/* 连接器 */}
      <mesh position={[1.8, 0.35, 0]}>
        <boxGeometry args={[0.15, 0.1, 0.2]} />
        <meshToonMaterial color="#333" />
      </mesh>
      <mesh position={[-1.8, 0.35, 0]}>
        <boxGeometry args={[0.15, 0.1, 0.2]} />
        <meshToonMaterial color="#333" />
      </mesh>
    </group>
  );
}

// 通用车轮组件
function Wheel({ position, size = 0.15 }: { position: [number, number, number]; size?: number }) {
  return (
    <group position={position}>
      {/* 轮胎 */}
      <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
        <cylinderGeometry args={[size, size, 0.1, 24]} />
        <meshToonMaterial color="#1A1A1A" />
      </mesh>
      {/* 轮毂 */}
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[size * 0.6, size * 0.6, 0.12, 24]} />
        <meshToonMaterial color="#888" />
      </mesh>
      {/* 轮毂中心 */}
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[size * 0.2, size * 0.2, 0.14, 16]} />
        <meshToonMaterial color="#333" />
      </mesh>
    </group>
  );
}

// 火车车轮
function TrainWheel({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
        <cylinderGeometry args={[0.2, 0.2, 0.08, 24]} />
        <meshToonMaterial color="#333" />
      </mesh>
      {/* 辐条 */}
      {[...Array(6)].map((_, i) => (
        <mesh key={i} rotation={[Math.PI / 2, (i / 6) * Math.PI * 2, 0]}>
          <boxGeometry args={[0.35, 0.02, 0.02]} />
          <meshToonMaterial color="#666" />
        </mesh>
      ))}
    </group>
  );
}

// ==================== 普通汽车模型 ====================
export function CarModel({ color = '#E53935', scale = 1 }: { color?: string; scale?: number }) {
  return (
    <group scale={scale}>
      {/* 底盘 */}
      <mesh position={[0, 0.12, 0]} castShadow>
        <boxGeometry args={[1.8, 0.1, 0.85]} />
        <meshToonMaterial color="#1A1A1A" />
      </mesh>
      
      {/* 车身下部 */}
      <mesh position={[0, 0.35, 0]} castShadow>
        <boxGeometry args={[1.7, 0.35, 0.8]} />
        <meshToonMaterial color={color} />
      </mesh>
      
      {/* 车身上部 */}
      <mesh position={[0, 0.7, 0]} castShadow>
        <boxGeometry args={[1.0, 0.35, 0.75]} />
        <meshToonMaterial color={color} />
      </mesh>
      
      {/* 挡风玻璃 - 前 */}
      <mesh position={[0.55, 0.6, 0]} rotation={[0, 0, 0.3]}>
        <boxGeometry args={[0.35, 0.35, 0.7]} />
        <meshToonMaterial color="#87CEEB" transparent opacity={0.7} />
      </mesh>
      
      {/* 挡风玻璃 - 后 */}
      <mesh position={[-0.55, 0.6, 0]} rotation={[0, 0, -0.3]}>
        <boxGeometry args={[0.35, 0.35, 0.7]} />
        <meshToonMaterial color="#87CEEB" transparent opacity={0.7} />
      </mesh>
      
      {/* 侧窗 */}
      <mesh position={[0, 0.7, 0.38]}>
        <boxGeometry args={[0.8, 0.25, 0.02]} />
        <meshToonMaterial color="#87CEEB" transparent opacity={0.7} />
      </mesh>
      <mesh position={[0, 0.7, -0.38]}>
        <boxGeometry args={[0.8, 0.25, 0.02]} />
        <meshToonMaterial color="#87CEEB" transparent opacity={0.7} />
      </mesh>
      
      {/* 前灯 */}
      <mesh position={[0.85, 0.35, 0.28]}>
        <sphereGeometry args={[0.06, 16, 16]} />
        <meshStandardMaterial color="#FFFFFF" emissive="#FFFF00" emissiveIntensity={0.2} />
      </mesh>
      <mesh position={[0.85, 0.35, -0.28]}>
        <sphereGeometry args={[0.06, 16, 16]} />
        <meshStandardMaterial color="#FFFFFF" emissive="#FFFF00" emissiveIntensity={0.2} />
      </mesh>
      
      {/* 尾灯 */}
      <mesh position={[-0.85, 0.35, 0.3]}>
        <boxGeometry args={[0.03, 0.08, 0.12]} />
        <meshStandardMaterial color="#FF0000" emissive="#FF0000" emissiveIntensity={0.2} />
      </mesh>
      <mesh position={[-0.85, 0.35, -0.3]}>
        <boxGeometry args={[0.03, 0.08, 0.12]} />
        <meshStandardMaterial color="#FF0000" emissive="#FF0000" emissiveIntensity={0.2} />
      </mesh>
      
      {/* 车轮 */}
      <Wheel position={[0.55, 0.12, 0.42]} size={0.12} />
      <Wheel position={[0.55, 0.12, -0.42]} size={0.12} />
      <Wheel position={[-0.55, 0.12, 0.42]} size={0.12} />
      <Wheel position={[-0.55, 0.12, -0.42]} size={0.12} />
    </group>
  );
}
