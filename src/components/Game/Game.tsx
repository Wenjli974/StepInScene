import { Canvas } from '@react-three/fiber';
import { KeyboardControls } from '@react-three/drei';
import { GameScene } from './GameScene';
import { GameUI } from '../UI/GameUI';
import { useMemo } from 'react';

// 键盘控制映射
export enum Controls {
  forward = 'forward',
  backward = 'backward',
  left = 'left',
  right = 'right',
}

export function Game() {
  const keyboardMap = useMemo(
    () => [
      { name: Controls.forward, keys: ['ArrowUp', 'KeyW'] },
      { name: Controls.backward, keys: ['ArrowDown', 'KeyS'] },
      { name: Controls.left, keys: ['ArrowLeft', 'KeyA'] },
      { name: Controls.right, keys: ['ArrowRight', 'KeyD'] },
    ],
    []
  );

  return (
    <div className="w-full h-full relative">
      <KeyboardControls map={keyboardMap}>
        <Canvas
          shadows
          camera={{ position: [0, 8, 12], fov: 50 }}
          style={{ background: 'linear-gradient(to bottom, #87CEEB, #E0F6FF)' }}
        >
          <GameScene />
        </Canvas>
      </KeyboardControls>
      
      {/* UI层 */}
      <GameUI />
    </div>
  );
}
