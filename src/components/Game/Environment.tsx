import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

export function Environment() {
  return (
    <>
      {/* 天空背景 */}
      <Sky />
      
      {/* 地面 - 草地 */}
      <Ground />
      
      {/* 道路 */}
      <Road />
      
      {/* 站台 */}
      <Platform />
      
      {/* 铁轨 */}
      <RailwayTrack />
      
      {/* 环境装饰 - 使用GLTF模型 */}
      <EnvironmentDecorations />
      
      {/* 道具装饰 */}
      <PropDecorations />
    </>
  );
}

function Sky() {
  const cloudsRef = useRef<THREE.Group>(null);
  
  useFrame((state) => {
    if (cloudsRef.current) {
      cloudsRef.current.rotation.y = state.clock.elapsedTime * 0.01;
    }
  });
  
  return (
    <>
      {/* 太阳 */}
      <group position={[25, 30, -40]}>
        <mesh>
          <sphereGeometry args={[4, 32, 32]} />
          <meshBasicMaterial color="#FFE87C" />
        </mesh>
        {/* 光晕 */}
        <mesh>
          <sphereGeometry args={[5, 32, 32]} />
          <meshBasicMaterial color="#FFEB3B" transparent opacity={0.3} />
        </mesh>
      </group>
      
      {/* 云朵组 */}
      <group ref={cloudsRef}>
        <Cloud position={[-20, 20, -25]} scale={2} />
        <Cloud position={[15, 22, -30]} scale={1.5} />
        <Cloud position={[30, 18, -20]} scale={1.2} />
        <Cloud position={[-10, 25, -35]} scale={2.2} />
        <Cloud position={[5, 19, -28]} scale={1.8} />
        <Cloud position={[-30, 21, -22]} scale={1.4} />
      </group>
    </>
  );
}

function Cloud({ position, scale }: { position: [number, number, number]; scale: number }) {
  return (
    <group position={position} scale={scale}>
      <mesh position={[0, 0, 0]}>
        <sphereGeometry args={[1.5, 16, 16]} />
        <meshToonMaterial color="#FFFFFF" />
      </mesh>
      <mesh position={[1.5, 0.2, 0]}>
        <sphereGeometry args={[1.2, 16, 16]} />
        <meshToonMaterial color="#FFFFFF" />
      </mesh>
      <mesh position={[-1.5, 0.1, 0]}>
        <sphereGeometry args={[1.3, 16, 16]} />
        <meshToonMaterial color="#FFFFFF" />
      </mesh>
      <mesh position={[0.7, 0.7, 0]}>
        <sphereGeometry args={[1, 16, 16]} />
        <meshToonMaterial color="#FFFFFF" />
      </mesh>
      <mesh position={[-0.7, 0.5, 0]}>
        <sphereGeometry args={[0.9, 16, 16]} />
        <meshToonMaterial color="#FFFFFF" />
      </mesh>
    </group>
  );
}

function Ground() {
  return (
    <>
      {/* 主草地 */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, 0]} receiveShadow>
        <planeGeometry args={[120, 120]} />
        <meshToonMaterial color="#7CB342" />
      </mesh>
      
      {/* 沙滩区域 */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -15]} receiveShadow>
        <planeGeometry args={[60, 15]} />
        <meshToonMaterial color="#F5DEB3" />
      </mesh>
      
      {/* 草地纹理装饰 */}
      {[...Array(50)].map((_, i) => {
        const x = (Math.random() - 0.5) * 80;
        const z = (Math.random() - 0.5) * 80;
        // 避开道路和站台区域
        if (Math.abs(z - 8) < 4 || (Math.abs(z + 4) < 5 && Math.abs(x) < 12)) return null;
        return (
          <mesh key={i} position={[x, 0.02, z]} rotation={[-Math.PI / 2, 0, Math.random() * Math.PI]}>
            <circleGeometry args={[0.3 + Math.random() * 0.3, 8]} />
            <meshToonMaterial color={Math.random() > 0.5 ? '#8BC34A' : '#689F38'} />
          </mesh>
        );
      })}
    </>
  );
}

function Road() {
  return (
    <group>
      {/* 主道路 - motorway */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 8]} receiveShadow>
        <planeGeometry args={[50, 7]} />
        <meshToonMaterial color="#37474F" />
      </mesh>
      
      {/* 道路边缘 */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.025, 11.6]}>
        <planeGeometry args={[50, 0.3]} />
        <meshToonMaterial color="#FFFFFF" />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.025, 4.4]}>
        <planeGeometry args={[50, 0.3]} />
        <meshToonMaterial color="#FFFFFF" />
      </mesh>
      
      {/* 道路中线 */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, 8]}>
        <planeGeometry args={[48, 0.1]} />
        <meshToonMaterial color="#FFFFFF" />
      </mesh>
      
      {/* 虚线标记 */}
      {Array.from({ length: 20 }).map((_, i) => (
        <mesh key={i} rotation={[-Math.PI / 2, 0, 0]} position={[-22 + i * 2.3, 0.035, 8]}>
          <planeGeometry args={[1.5, 0.12]} />
          <meshToonMaterial color="#FFC107" />
        </mesh>
      ))}
      
      {/* 人行道 */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, 4]} receiveShadow>
        <planeGeometry args={[50, 1.5]} />
        <meshToonMaterial color="#BDBDBD" />
      </mesh>
      
      {/* 人行道砖块纹理 */}
      {Array.from({ length: 40 }).map((_, i) => (
        <mesh key={i} rotation={[-Math.PI / 2, 0, 0]} position={[-23 + i * 1.2, 0.035, 4]}>
          <planeGeometry args={[1, 1.3]} />
          <meshToonMaterial color="#9E9E9E" />
        </mesh>
      ))}
      
      {/* 斑马线 */}
      <group position={[-15, 0.04, 8]}>
        {Array.from({ length: 8 }).map((_, i) => (
          <mesh key={i} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -2.5 + i * 0.7]}>
            <planeGeometry args={[3, 0.5]} />
            <meshToonMaterial color="#FFFFFF" />
          </mesh>
        ))}
      </group>
    </group>
  );
}

function Platform() {
  return (
    <group position={[0, 0, -4]}>
      {/* 站台主体 */}
      <mesh position={[0, 0.35, 0]} receiveShadow castShadow>
        <boxGeometry args={[22, 0.7, 7]} />
        <meshToonMaterial color="#CFD8DC" />
      </mesh>
      
      {/* 站台顶面装饰 */}
      <mesh position={[0, 0.71, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[21.8, 6.8]} />
        <meshToonMaterial color="#ECEFF1" />
      </mesh>
      
      {/* 站台边缘警示条 - 黄黑相间 */}
      {Array.from({ length: 20 }).map((_, i) => (
        <mesh key={i} position={[-10 + i * 1.1, 0.72, 3.4]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[0.55, 0.4]} />
          <meshToonMaterial color={i % 2 === 0 ? '#FFC107' : '#212121'} />
        </mesh>
      ))}
      
      {/* 站台顶棚支柱 */}
      {[-7, 0, 7].map((x, i) => (
        <group key={i} position={[x, 0, 0]}>
          <mesh position={[0, 3, 0]} castShadow>
            <cylinderGeometry args={[0.12, 0.15, 5.3]} />
            <meshToonMaterial color="#455A64" />
          </mesh>
          {/* 支柱底座 */}
          <mesh position={[0, 0.8, 0]} castShadow>
            <cylinderGeometry args={[0.2, 0.25, 0.2, 16]} />
            <meshToonMaterial color="#37474F" />
          </mesh>
        </group>
      ))}
      
      {/* 站台顶棚 */}
      <mesh position={[0, 5.5, 0]} castShadow>
        <boxGeometry args={[20, 0.25, 6]} />
        <meshToonMaterial color="#37474F" />
      </mesh>
      
      {/* 顶棚边缘装饰 */}
      <mesh position={[0, 5.35, 3]}>
        <boxGeometry args={[20, 0.15, 0.1]} />
        <meshToonMaterial color="#263238" />
      </mesh>
      <mesh position={[0, 5.35, -3]}>
        <boxGeometry args={[20, 0.15, 0.1]} />
        <meshToonMaterial color="#263238" />
      </mesh>
      
      
      {/* 时钟 */}
      <group position={[0, 4.5, 0]}>
        <mesh castShadow>
          <cylinderGeometry args={[0.4, 0.4, 0.1, 32]} rotation={[Math.PI / 2, 0, 0]} />
          <meshToonMaterial color="#FFFFFF" />
        </mesh>
        <mesh position={[0, 0, 0.06]}>
          <cylinderGeometry args={[0.35, 0.35, 0.02, 32]} rotation={[Math.PI / 2, 0, 0]} />
          <meshToonMaterial color="#ECEFF1" />
        </mesh>
        {/* 时针分针 */}
        <mesh position={[0, 0.1, 0.07]} rotation={[0, 0, 0.5]}>
          <boxGeometry args={[0.02, 0.2, 0.01]} />
          <meshToonMaterial color="#1A1A1A" />
        </mesh>
        <mesh position={[0.08, 0.05, 0.07]} rotation={[0, 0, -0.8]}>
          <boxGeometry args={[0.015, 0.15, 0.01]} />
          <meshToonMaterial color="#1A1A1A" />
        </mesh>
      </group>
    </group>
  );
}

function RailwayTrack() {
  return (
    <group position={[0, 0.05, -8]}>
      {/* 铁轨底座/碎石 */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]}>
        <planeGeometry args={[35, 3.5]} />
        <meshToonMaterial color="#6D4C41" />
      </mesh>
      
      {/* 铁轨 */}
      <mesh position={[0, 0.12, -0.6]}>
        <boxGeometry args={[35, 0.08, 0.08]} />
        <meshStandardMaterial color="#78909C" metalness={0.8} roughness={0.3} />
      </mesh>
      <mesh position={[0, 0.12, 0.6]}>
        <boxGeometry args={[35, 0.08, 0.08]} />
        <meshStandardMaterial color="#78909C" metalness={0.8} roughness={0.3} />
      </mesh>
      
      {/* 枕木 */}
      {Array.from({ length: 30 }).map((_, i) => (
        <mesh key={i} position={[-14.5 + i * 1, 0.06, 0]}>
          <boxGeometry args={[0.25, 0.08, 1.6]} />
          <meshToonMaterial color="#4E342E" />
        </mesh>
      ))}
      
      {/* 铁轨碎石装饰 */}
      {Array.from({ length: 60 }).map((_, i) => {
        const x = -17 + (i % 30) * 1.2;
        const z = i < 30 ? -1.4 : 1.4;
        return (
          <mesh key={i} position={[x, 0.02, z]}>
            <dodecahedronGeometry args={[0.08 + Math.random() * 0.05]} />
            <meshToonMaterial color="#8D6E63" />
          </mesh>
        );
      })}
    </group>
  );
}

// 环境装饰 - 使用程序化生成的树木和建筑
function EnvironmentDecorations() {
  return (
    <group>
      {/* 树木 - 左侧 */}
      <Tree position={[-16, 0, 1]} scale={1.5} />
      <Tree position={[-13, 0, 2.5]} scale={1.3} />
      <Tree position={[-19, 0, -2]} scale={1.4} />
      
      {/* 树木 - 右侧 */}
      <Tree position={[16, 0, 1]} scale={1.4} />
      <Tree position={[13, 0, 0]} scale={1.2} />
      <Tree position={[19, 0, -3]} scale={1.3} />
      
      {/* 背景树木 */}
      <Tree position={[-20, 0, 12]} scale={1.6} />
      <Tree position={[20, 0, 12]} scale={1.5} />
      
      {/* 房子 - 背景建筑 */}
      <House position={[-22, 0, -15]} rotation={Math.PI / 4} color="#FFB74D" />
      <House position={[22, 0, -15]} rotation={-Math.PI / 4} color="#81C784" />
      <House position={[0, 0, -20]} rotation={0} color="#64B5F6" />
      
      {/* 岩石装饰 */}
      <Rock position={[-14, 0, 0]} scale={1} />
      <Rock position={[14, 0, 0.5]} scale={0.8} />
      <Rock position={[-11, 0, 3]} scale={0.6} />
      <Rock position={[11, 0, 3]} scale={0.7} />
      <Rock position={[-8, 0, 2]} scale={0.5} />
    </group>
  );
}

// 道具装饰
function PropDecorations() {
  return (
    <group>
      {/* 长椅 */}
      <Bench position={[-3, 0.7, -2]} rotation={0} />
      <Bench position={[3, 0.7, -2]} rotation={0} />
      
      {/* 路灯 */}
      <StreetLight position={[-12, 0, 4.5]} />
      <StreetLight position={[0, 0, 4.5]} />
      <StreetLight position={[12, 0, 4.5]} />
      
      {/* 花坛 */}
      <FlowerBed position={[-7, 0.7, -5]} />
      <FlowerBed position={[7, 0.7, -5]} />
      
      {/* 垃圾桶 */}
      <TrashBin position={[-9, 0.7, -1.5]} />
      <TrashBin position={[9, 0.7, -1.5]} />
    </group>
  );
}

function Bench({ position, rotation }: { position: [number, number, number]; rotation: number }) {
  return (
    <group position={position} rotation={[0, rotation, 0]}>
      {/* 座位 */}
      <mesh castShadow>
        <boxGeometry args={[2, 0.08, 0.45]} />
        <meshToonMaterial color="#A1887F" />
      </mesh>
      {/* 座位木条 */}
      {[-0.8, -0.4, 0, 0.4, 0.8].map((x, i) => (
        <mesh key={i} position={[x, 0.01, 0]} castShadow>
          <boxGeometry args={[0.35, 0.06, 0.42]} />
          <meshToonMaterial color="#8D6E63" />
        </mesh>
      ))}
      {/* 靠背 */}
      <mesh position={[0, 0.35, -0.2]} castShadow>
        <boxGeometry args={[2, 0.5, 0.08]} />
        <meshToonMaterial color="#A1887F" />
      </mesh>
      {/* 靠背木条 */}
      {[-0.8, -0.4, 0, 0.4, 0.8].map((x, i) => (
        <mesh key={i} position={[x, 0.35, -0.18]} castShadow>
          <boxGeometry args={[0.35, 0.45, 0.06]} />
          <meshToonMaterial color="#8D6E63" />
        </mesh>
      ))}
      {/* 腿 */}
      {[-0.85, 0.85].map((x, i) => (
        <group key={i} position={[x, -0.2, 0]}>
          <mesh castShadow>
            <boxGeometry args={[0.08, 0.4, 0.4]} />
            <meshToonMaterial color="#5D4037" />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function StreetLight({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      {/* 灯柱 */}
      <mesh position={[0, 2.2, 0]} castShadow>
        <cylinderGeometry args={[0.06, 0.1, 4.4]} />
        <meshToonMaterial color="#37474F" />
      </mesh>
      {/* 灯头弯臂 */}
      <mesh position={[0.2, 4.3, 0]} rotation={[0, 0, 0.3]}>
        <cylinderGeometry args={[0.04, 0.04, 0.5]} />
        <meshToonMaterial color="#37474F" />
      </mesh>
      {/* 灯罩 */}
      <mesh position={[0.35, 4.2, 0]} rotation={[0, 0, Math.PI / 6]}>
        <coneGeometry args={[0.2, 0.3, 16]} />
        <meshToonMaterial color="#455A64" />
      </mesh>
      {/* 灯泡 */}
      <mesh position={[0.35, 4.05, 0]}>
        <sphereGeometry args={[0.1, 16, 16]} />
        <meshStandardMaterial color="#FFF9C4" emissive="#FFE082" emissiveIntensity={0.5} />
      </mesh>
      {/* 灯柱底座 */}
      <mesh position={[0, 0.1, 0]} castShadow>
        <cylinderGeometry args={[0.15, 0.2, 0.2, 16]} />
        <meshToonMaterial color="#263238" />
      </mesh>
    </group>
  );
}

function FlowerBed({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      {/* 花坛边框 */}
      <mesh castShadow>
        <boxGeometry args={[2, 0.3, 1]} />
        <meshToonMaterial color="#8D6E63" />
      </mesh>
      {/* 土壤 */}
      <mesh position={[0, 0.12, 0]}>
        <boxGeometry args={[1.85, 0.1, 0.85]} />
        <meshToonMaterial color="#5D4037" />
      </mesh>
      {/* 花朵 */}
      {[
        { x: -0.6, z: 0, color: '#E91E63' },
        { x: -0.2, z: 0.2, color: '#FFEB3B' },
        { x: 0.2, z: -0.1, color: '#9C27B0' },
        { x: 0.6, z: 0.15, color: '#FF5722' },
        { x: 0, z: -0.25, color: '#2196F3' },
      ].map((flower, i) => (
        <group key={i} position={[flower.x, 0.35, flower.z]}>
          {/* 茎 */}
          <mesh>
            <cylinderGeometry args={[0.02, 0.02, 0.3]} />
            <meshToonMaterial color="#4CAF50" />
          </mesh>
          {/* 花 */}
          <mesh position={[0, 0.2, 0]}>
            <sphereGeometry args={[0.1, 16, 16]} />
            <meshToonMaterial color={flower.color} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

// 树木组件
function Tree({ position, scale = 1 }: { position: [number, number, number]; scale?: number }) {
  return (
    <group position={position} scale={scale}>
      {/* 树干 */}
      <mesh position={[0, 1.5, 0]} castShadow>
        <cylinderGeometry args={[0.2, 0.35, 3]} />
        <meshToonMaterial color="#8D6E63" />
      </mesh>
      {/* 树冠 - 多层球形 */}
      <mesh position={[0, 3.5, 0]} castShadow>
        <sphereGeometry args={[1.2, 16, 16]} />
        <meshToonMaterial color="#4CAF50" />
      </mesh>
      <mesh position={[-0.5, 3.2, 0.3]} castShadow>
        <sphereGeometry args={[0.8, 16, 16]} />
        <meshToonMaterial color="#66BB6A" />
      </mesh>
      <mesh position={[0.5, 3.3, -0.2]} castShadow>
        <sphereGeometry args={[0.7, 16, 16]} />
        <meshToonMaterial color="#81C784" />
      </mesh>
      <mesh position={[0, 4.2, 0]} castShadow>
        <sphereGeometry args={[0.6, 16, 16]} />
        <meshToonMaterial color="#A5D6A7" />
      </mesh>
    </group>
  );
}

// 房子组件
function House({ position, rotation = 0, color = '#FFB74D' }: { position: [number, number, number]; rotation?: number; color?: string }) {
  return (
    <group position={position} rotation={[0, rotation, 0]}>
      {/* 房子主体 */}
      <mesh position={[0, 1.5, 0]} castShadow>
        <boxGeometry args={[3, 3, 3]} />
        <meshToonMaterial color={color} />
      </mesh>
      {/* 屋顶 */}
      <mesh position={[0, 3.5, 0]} castShadow>
        <coneGeometry args={[2.5, 1.5, 4]} />
        <meshToonMaterial color="#D32F2F" />
      </mesh>
      {/* 门 */}
      <mesh position={[0, 0.8, 1.51]}>
        <boxGeometry args={[0.8, 1.6, 0.02]} />
        <meshToonMaterial color="#5D4037" />
      </mesh>
      {/* 窗户 */}
      <mesh position={[-0.8, 2, 1.51]}>
        <boxGeometry args={[0.6, 0.6, 0.02]} />
        <meshToonMaterial color="#81D4FA" />
      </mesh>
      <mesh position={[0.8, 2, 1.51]}>
        <boxGeometry args={[0.6, 0.6, 0.02]} />
        <meshToonMaterial color="#81D4FA" />
      </mesh>
    </group>
  );
}

// 岩石组件
function Rock({ position, scale = 1 }: { position: [number, number, number]; scale?: number }) {
  return (
    <group position={position} scale={scale}>
      <mesh position={[0, 0.25, 0]} castShadow>
        <dodecahedronGeometry args={[0.5]} />
        <meshToonMaterial color="#9E9E9E" />
      </mesh>
      <mesh position={[0.3, 0.15, 0.2]} castShadow>
        <dodecahedronGeometry args={[0.25]} />
        <meshToonMaterial color="#757575" />
      </mesh>
    </group>
  );
}

// 垃圾桶组件
function TrashBin({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      {/* 桶身 */}
      <mesh position={[0, 0.3, 0]} castShadow>
        <cylinderGeometry args={[0.25, 0.2, 0.6, 16]} />
        <meshToonMaterial color="#4CAF50" />
      </mesh>
      {/* 桶盖 */}
      <mesh position={[0, 0.65, 0]} castShadow>
        <cylinderGeometry args={[0.28, 0.28, 0.08, 16]} />
        <meshToonMaterial color="#388E3C" />
      </mesh>
    </group>
  );
}
