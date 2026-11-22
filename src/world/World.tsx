import { useEffect, useRef } from 'react';
import { useStory } from '@/story/store';
import { Game } from './engine/Game';
import { Hud } from './Hud';
import { resetWorld, useWorld } from './state';
import './world.css';

/** 水果小镇：整个窗口是 3D 画面，上面盖一层和绘本一样的界面 */
export default function World() {
  const session = useWorld((state) => state.session);
  const showZh = useStory((state) => state.showZh);

  // 离开小镇时把摄像头关掉
  useEffect(() => () => useWorld.setState({ camera: 'off', cameraNote: '' }), []);

  return (
    <div className={showZh ? 'world' : 'world no-zh'}>
      {/* 重新开始时换一个 key，整个小镇重建 */}
      <Town key={session} />
      <div className="book w-hud">
        <Hud />
      </div>
    </div>
  );
}

function Town() {
  const mount = useRef<HTMLDivElement>(null);
  const layer = useRef<HTMLDivElement>(null);

  useEffect(() => {
    resetWorld();
    const game = new Game(mount.current!, layer.current!);
    return () => game.dispose();
  }, []);

  return (
    <>
      <div className="w-canvas" ref={mount} />
      <div className="w-labels" ref={layer} />
    </>
  );
}
