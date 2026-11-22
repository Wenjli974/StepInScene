import { say } from '@/lib/speech';
import { artUrl, episode, useStory } from '@/story/store';
import { Puppet } from './Puppet';

/** 提示用得少就是三颗星 */
const HINTS_FOR_FULL_STARS = 2;

export function Ending() {
  const hints = useStory((state) => state.hints);
  const start = useStory((state) => state.start);
  const toCover = useStory((state) => state.toCover);
  const { ending, list } = episode;
  const stars = hints <= HINTS_FOR_FULL_STARS ? 3 : 2;

  return (
    <>
      <div className="page-stack page-stack-a" />
      <div className="page-stack page-stack-b" />
      <main className="page">
        <div className="page-art is-faded">
          <img src={artUrl(ending.background)} alt="" />
        </div>

        {ending.sprites.map((sprite) => (
          <Puppet
            key={sprite.id}
            sprite={sprite}
            className="is-cheering"
            onTap={() => sprite.word && say({ text: sprite.word })}
          />
        ))}

        <div className="ending-card">
          <div className="stars" aria-label={`${stars} 颗星`}>
            {[0, 1, 2].map((index) => (
              <i
                key={index}
                className={index < stars ? 'is-on' : ''}
                style={{ animationDelay: `${0.2 + index * 0.25}s` }}
              />
            ))}
          </div>
          <h1>{ending.line.en}</h1>
          <p>{ending.line.zh}</p>

          <div className="stickers">
            {list.map((item) => (
              <button
                key={item.id}
                type="button"
                className="sticker"
                title={item.zh}
                onClick={() => say({ text: item.word })}
              >
                <img src={artUrl(item.art)} alt="" />
                <span>{item.word}</span>
              </button>
            ))}
          </div>
        </div>
      </main>

      <footer className="task task-ending">
        <button type="button" className="chip" onClick={start}>
          再来一次
        </button>
        <button type="button" className="chip chip-plain" onClick={toCover}>
          回到封面
        </button>
      </footer>
    </>
  );
}
