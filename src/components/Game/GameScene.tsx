import { Environment } from './Environment';
import { Player } from '../Characters/Player';
import { NPCManager } from '../Characters/NPCManager';
import { VehicleManager } from '../Vehicles/VehicleManager';
import { CameraController } from './CameraController';
import { ClickToMove } from './ClickToMove';

export function GameScene() {
  return (
    <>
      {/* 光照 */}
      <ambientLight intensity={0.6} />
      <directionalLight
        position={[10, 15, 10]}
        intensity={1.2}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-far={50}
        shadow-camera-left={-20}
        shadow-camera-right={20}
        shadow-camera-top={20}
        shadow-camera-bottom={-20}
      />
      
      {/* 环境 */}
      <Environment />
      
      {/* 点击移动 */}
      <ClickToMove />
      
      {/* 玩家 */}
      <Player />
      
      {/* NPC管理器 */}
      <NPCManager />
      
      {/* 交通工具 */}
      <VehicleManager />
      
      {/* 摄像机控制 */}
      <CameraController />
      
      {/* 雾效 */}
      <fog attach="fog" args={['#87CEEB', 30, 80]} />
    </>
  );
}
