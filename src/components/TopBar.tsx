import { artUrl, episode, steps, useStory } from '@/story/store';
import type { Scene } from '@/story/types';
import { BasketIcon } from './icons';

/** 当前这一幕的小节：做完的打勾色，正在做的展开显示名字，点一下可以跳过去 */
function Parts({ scene, sceneIndex }: { scene: Scene; sceneIndex: number }) {
  const current = useStory((state) => steps[state.index].part);
  const jumpTo = useStory((state) => state.jumpTo);

  return (
    <ol className="parts">
      {scene.parts.map(
        (part, index) =>
          part.title && (
            <li key={part.id}>
              <button
                type="button"
                className={`part ${index < current ? 'is-done' : index === current ? 'is-current' : ''}`}
                title={`跳到小节：${part.title.zh}`}
                onClick={() => jumpTo(sceneIndex, index)}
              >
                {part.art && <img src={artUrl(part.art)} alt="" />}
                {index === current && part.title.zh}
              </button>
            </li>
          ),
      )}
    </ol>
  );
}

export function TopBar() {
  const phase = useStory((state) => state.phase);
  const sceneIndex = useStory((state) => steps[state.index].scene);
  const collected = useStory((state) => state.world.collected.length);
  const jumpTo = useStory((state) => state.jumpTo);

  const actClass = (index: number) => {
    if (phase === 'ending' || (phase === 'story' && index < sceneIndex)) return 'act is-done';
    return phase === 'story' && index === sceneIndex ? 'act is-current' : 'act';
  };

  return (
    <header className="topbar">
      <div className="title-pill">
        <span className="title-en">{episode.title.en}</span>
        <span className="title-zh">{episode.title.zh}</span>
      </div>

      <ol className="acts">
        {episode.scenes.map((scene, index) => (
          <li key={scene.id}>
            <button
              type="button"
              className={actClass(index)}
              title={`跳到第 ${index + 1} 幕`}
              onClick={() => jumpTo(index)}
            >
              <b>{index + 1}</b>
              {scene.title}
            </button>
            {phase === 'story' && index === sceneIndex && scene.parts.some((part) => part.title) && (
              <Parts scene={scene} sceneIndex={index} />
            )}
          </li>
        ))}
        <li>
          <span className={phase === 'ending' ? 'act is-current' : 'act'}>
            <b>★</b>贴纸
          </span>
        </li>
      </ol>

      <div className="basket-pill">
        <BasketIcon />
        <span className="basket-count">
          {collected}/{episode.list.length}
        </span>
        <small>买到了</small>
      </div>
    </header>
  );
}
