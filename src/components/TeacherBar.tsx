import { toggleFullscreen } from '@/lib/fullscreen';
import { currentStep, useStory } from '@/story/store';
import {
  BackIcon,
  BulbIcon,
  FullscreenIcon,
  HomeIcon,
  NextIcon,
  PlayIcon,
  SpeakerIcon,
} from './icons';

/** 右侧的老师工具：默认自动往下走，老师随时可以接管 */
export function TeacherBar() {
  const index = useStory((state) => state.index);
  const solved = useStory((state) => state.solved);
  const showZh = useStory((state) => state.showZh);
  const auto = useStory((state) => state.auto);
  const wait = useStory((state) => state.wait);
  const tip = useStory((state) => currentStep(state).tip);
  // 每动一下就重新计时：全班卡住一阵子以后，"提示"按钮会自己晃起来
  const activity = useStory((state) => state.tapped.length + state.counted + state.missTick);
  const { back, replay, toggleZh, toggleAuto, hint, advance } = useStory.getState();

  return (
    <aside className="side teacher">
      <h2>老师</h2>
      <button type="button" className="tool" onClick={back} disabled={index === 0} title="上一步 (←)">
        <BackIcon />
        上一步
      </button>
      <button type="button" className="tool tool-replay" onClick={replay} title="重听 (R)">
        <SpeakerIcon />
        重听
      </button>
      <button
        type="button"
        className={`tool tool-zh ${showZh ? 'is-on' : ''}`}
        onClick={toggleZh}
        title="显示或隐藏中文 (Z)"
      >
        <em>中</em>中文
      </button>
      <button
        key={`${index}:${activity}`}
        type="button"
        className="tool tool-hint"
        onClick={hint}
        disabled={solved}
        title="提示 (H)"
      >
        <BulbIcon />
        提示
      </button>
      <button
        type="button"
        className={`tool tool-auto ${auto ? 'is-on' : ''}`}
        onClick={toggleAuto}
        title="做完一步后自动进入下一步 (A)"
      >
        <PlayIcon />
        自动
      </button>
      <button
        type="button"
        className={`tool tool-next ${solved ? '' : 'is-skip'} ${solved && !auto ? 'is-ready' : ''}`}
        onClick={advance}
        title="下一步 (→)"
      >
        {wait && (
          <i className="tool-wait" key={wait.tick} style={{ animationDuration: `${wait.ms}ms` }} />
        )}
        <NextIcon />
        {solved ? '下一步' : '跳过'}
      </button>

      {tip && (
        <p className="tip">
          <b>课堂提示</b>
          {tip}
        </p>
      )}
    </aside>
  );
}

/** 右下角的小按钮，任何时候都在 */
export function Corner() {
  const toCover = useStory((state) => state.toCover);
  return (
    <div className="corner">
      <button type="button" className="mini" onClick={toggleFullscreen} title="全屏 (F)" aria-label="全屏">
        <FullscreenIcon />
      </button>
      <button type="button" className="mini" onClick={toCover} title="回到封面" aria-label="回到封面">
        <HomeIcon />
      </button>
    </div>
  );
}
