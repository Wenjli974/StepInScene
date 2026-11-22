import { lazy, Suspense, useEffect } from 'react';
import { Cover } from './components/Cover';
import { Ending } from './components/Ending';
import { ShoppingList } from './components/ShoppingList';
import { Stage } from './components/Stage';
import { TaskBar } from './components/TaskBar';
import { Corner, TeacherBar } from './components/TeacherBar';
import { TopBar } from './components/TopBar';
import { toggleFullscreen } from './lib/fullscreen';
import { useStory } from './story/store';

/** 3D 小镇带着 three.js，比较大，进入时才加载 */
const World = lazy(() => import('./world/World'));

/** 整本书按 1600 x 900 设计，等比缩放到窗口大小 */
const DESIGN_WIDTH = 1600;
const DESIGN_HEIGHT = 900;

function useFitToWindow(): void {
  useEffect(() => {
    const fit = () => {
      const scale = Math.min(
        window.innerWidth / DESIGN_WIDTH,
        window.innerHeight / DESIGN_HEIGHT,
      );
      document.documentElement.style.setProperty('--fit', String(scale));
    };
    fit();
    window.addEventListener('resize', fit);
    return () => window.removeEventListener('resize', fit);
  }, []);
}

/** 键盘和翻页笔：→ / PageDown 下一步，← / PageUp 上一步 */
function useTeacherKeys(): void {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.target instanceof HTMLInputElement || event.ctrlKey || event.metaKey || event.altKey) {
        return;
      }
      const story = useStory.getState();
      if (story.phase === 'world') return; // 小镇里的按键由 3D 引擎自己管
      const actions: Record<string, () => void> = {
        ArrowRight: story.advance,
        PageDown: story.advance,
        ArrowLeft: story.back,
        PageUp: story.back,
        r: story.replay,
        h: story.hint,
        z: story.toggleZh,
        a: story.toggleAuto,
        f: toggleFullscreen,
      };
      const action = actions[event.key.length === 1 ? event.key.toLowerCase() : event.key];
      if (action) {
        event.preventDefault();
        action();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
}

export function App() {
  const phase = useStory((state) => state.phase);
  const showZh = useStory((state) => state.showZh);
  useFitToWindow();
  useTeacherKeys();

  if (phase === 'world') {
    return (
      <Suspense fallback={null}>
        <World />
      </Suspense>
    );
  }

  return (
    <div className={showZh ? 'book' : 'book no-zh'}>
      <TopBar />
      {phase === 'cover' && <Cover />}
      {phase === 'story' && (
        <>
          <ShoppingList />
          <Stage />
          <TeacherBar />
          <TaskBar />
        </>
      )}
      {phase === 'ending' && <Ending />}
      <Corner />
    </div>
  );
}
