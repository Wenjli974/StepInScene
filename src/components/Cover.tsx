import { say } from '@/lib/speech';
import { artUrl, episode, useStory } from '@/story/store';
import { NextIcon } from './icons';
import { Puppet } from './Puppet';

export function Cover() {
  const start = useStory((state) => state.start);
  const enterWorld = useStory((state) => state.enterWorld);
  const { cover, title, subtitle } = episode;

  return (
    <>
      <div className="page-stack page-stack-a" />
      <div className="page-stack page-stack-b" />
      <main className="page">
        <div className="page-art">
          <img src={artUrl(cover.background)} alt="" />
        </div>

        {cover.sprites.map((sprite) => (
          <Puppet
            key={sprite.id}
            sprite={sprite}
            onTap={() => sprite.word && say({ text: sprite.word })}
          />
        ))}

        <div className="cover-board">
          <small>{subtitle}</small>
          <h1>{title.en}</h1>
          <p>{title.zh}</p>
          <button type="button" className="start" onClick={enterWorld}>
            进入水果小镇
            <NextIcon />
          </button>
          <button type="button" className="start-book" onClick={start}>
            绘本模式
          </button>
        </div>
      </main>

      <footer className="task task-keys">
        <span>
          <kbd>→</kbd>下一步
        </span>
        <span>
          <kbd>←</kbd>上一步
        </span>
        <span>
          <kbd>R</kbd>重听
        </span>
        <span>
          <kbd>H</kbd>提示
        </span>
        <span>
          <kbd>Z</kbd>中文
        </span>
        <span>
          <kbd>A</kbd>自动翻页
        </span>
        <span>
          <kbd>F</kbd>全屏
        </span>
      </footer>
    </>
  );
}
