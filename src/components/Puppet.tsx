import { forwardRef, type ReactNode } from 'react';
import { POP, POP_TIMING } from '@/lib/usePulse';
import { artUrl, episode } from '@/story/store';
import type { SpriteDef } from '@/story/types';

interface Props {
  sprite: SpriteDef;
  className?: string;
  onTap?: () => void;
  children?: ReactNode;
}

/** 舞台上的一个纸偶：只管怎么画，不管剧情。 */
export const Puppet = forwardRef<HTMLButtonElement, Props>(function Puppet(
  { sprite, className = '', onTap, children },
  ref,
) {
  const isCharacter = sprite.id in episode.cast;
  const image = (
    <img
      src={artUrl(sprite.art)}
      alt=""
      draggable={false}
      // 让每个角色的晃动错开一点
      style={{ height: sprite.h, animationDelay: `${-(sprite.x % 7) * 0.4}s` }}
    />
  );

  return (
    <div className="sprite" style={{ left: sprite.x, bottom: sprite.y, zIndex: sprite.z ?? 1 }}>
      <button
        ref={ref}
        type="button"
        className={`puppet ${isCharacter ? 'is-character' : ''} ${className}`}
        aria-label={sprite.word ?? sprite.id}
        onClick={(event) => {
          event.currentTarget.animate(POP, POP_TIMING);
          onTap?.();
        }}
      >
        {sprite.card ? (
          <span className={`card ${sprite.caption ? '' : 'is-unknown'}`}>
            {image}
            <b>{sprite.caption ?? '?'}</b>
          </span>
        ) : (
          image
        )}
        {children}
      </button>
    </div>
  );
});
