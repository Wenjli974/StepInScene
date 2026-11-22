import { say } from '@/lib/speech';
import { artUrl, episode, useStory } from '@/story/store';
import { CheckIcon } from './icons';

/** 左侧的购物清单：认识了的词会亮起来，买到了就打勾。点一下可以听发音。 */
export function ShoppingList() {
  const known = useStory((state) => state.world.known);
  const collected = useStory((state) => state.world.collected);

  return (
    <aside className="side list">
      <h2>购物清单</h2>
      {episode.list.map((item) => {
        const got = collected.includes(item.id);
        const seen = got || known.includes(item.id);
        return (
          <button
            key={item.id}
            type="button"
            className={`list-item ${got ? 'is-got' : seen ? 'is-known' : ''}`}
            disabled={!seen}
            title={seen ? item.zh : undefined}
            onClick={() => say({ text: item.word })}
          >
            <img src={artUrl(item.art)} alt="" />
            <span>{seen ? item.word : '?'}</span>
            {seen && item.count && <em>×{item.count}</em>}
            {got && (
              <i>
                <CheckIcon />
              </i>
            )}
          </button>
        );
      })}
    </aside>
  );
}
