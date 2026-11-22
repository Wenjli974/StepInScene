import { useRef, type CSSProperties } from 'react';
import { HOP, HOP_TIMING, POP, POP_TIMING, usePulse } from '@/lib/usePulse';
import {
  artUrl,
  currentPart,
  currentScene,
  episode,
  isCalling,
  isHintTarget,
  isPointedAt,
  useStory,
} from '@/story/store';
import type { Line, Part, Scene, SpriteDef } from '@/story/types';
import { SpeakerIcon } from './icons';
import { marked } from './marked';
import { Puppet } from './Puppet';

/** 书页内侧的宽度，纸偶坐标都以它为准 */
const STAGE_WIDTH = 1208;
/** 挂着"点我"牌子的纸偶要排到别的纸偶前面，牌子才不会被挡住 */
const POINTED_Z = 12;

function Sprite({ sprite, talking, badge }: { sprite: SpriteDef; talking: boolean; badge?: number }) {
  const ref = useRef<HTMLButtonElement>(null);
  const tapSprite = useStory((state) => state.tapSprite);
  const calling = useStory((state) => isCalling(state, sprite.id));
  const pointed = useStory((state) => isPointedAt(state, sprite.id));
  const hintTick = useStory((state) => (isHintTarget(state, sprite.id) ? state.hintTick : 0));
  const landTick = useStory((state) =>
    currentScene(state).basket === sprite.id ? state.landTick : 0,
  );
  usePulse(ref, hintTick, HOP, HOP_TIMING);
  usePulse(ref, landTick, POP, POP_TIMING);

  return (
    <Puppet
      ref={ref}
      sprite={pointed ? { ...sprite, z: POINTED_Z } : sprite}
      className={talking ? 'is-talking' : ''}
      onTap={() => tapSprite(sprite.id)}
    >
      {calling && (
        <>
          <span className="sparkle sparkle-a" />
          <span className="sparkle sparkle-b" />
          <span className="sparkle sparkle-c" />
        </>
      )}
      {pointed && <span className="tap-me">点我</span>}
      {badge !== undefined && <span className="badge">{badge}</span>}
    </Puppet>
  );
}

const BUBBLE_EDGE = 20; // 气泡离书页边缘的最小距离
const BUBBLE_LEAD = 90; // 气泡比说话的人往外探出多少
const TAIL_HALF = 17;
const TAIL_MIN = 30;

/** 气泡固定在书页上方，小尾巴指向说话的人 */
function Bubble({ line, speakerX }: { line: Line; speakerX: number }) {
  const replay = useStory((state) => state.replay);
  const member = episode.cast[line.who];
  const onRight = speakerX > STAGE_WIDTH / 2;
  const fromSide = onRight ? STAGE_WIDTH - speakerX : speakerX;
  const edge = Math.max(BUBBLE_EDGE, fromSide - BUBBLE_LEAD);
  const tail = Math.max(TAIL_MIN, fromSide - edge - TAIL_HALF);
  const style = { [onRight ? 'right' : 'left']: edge, '--tail': `${tail}px` } as CSSProperties;

  return (
    <div className={`bubble ${onRight ? 'is-right' : ''}`} style={style}>
      <span className="bubble-who" style={{ background: member.color }}>
        {member.name}
      </span>
      <p className="bubble-en">{marked(line.en)}</p>
      <p className="bubble-zh">{line.zh}</p>
      <button type="button" className="speak" onClick={replay} aria-label="重听这句话">
        <SpeakerIcon />
      </button>
    </div>
  );
}

/** 进入一个新的小节时，在画面中间闪一下的标题卡 */
function PartBanner({ scene, part }: { scene: Scene; part: Part }) {
  if (!part.title) return null;
  const titled = scene.parts.filter((candidate) => candidate.title);
  return (
    <div className="part-banner">
      {part.art && <img src={artUrl(part.art)} alt="" />}
      <div>
        <small>
          第 {titled.indexOf(part) + 1} 小节 · 共 {titled.length} 小节
        </small>
        <b>{part.title.zh}</b>
        <span>{part.title.en}</span>
      </div>
    </div>
  );
}

const BURST_COLORS = ['#ffd45e', '#f2766b', '#8fd6b4', '#9fd4f2'];
const BURST_STARS = Array.from({ length: 14 }, (_, index) => {
  const angle = (index / 14) * Math.PI * 2;
  const distance = 150 + (index % 3) * 60;
  return {
    '--dx': `${Math.cos(angle) * distance}px`,
    '--dy': `${Math.sin(angle) * distance}px`,
    '--c': BURST_COLORS[index % BURST_COLORS.length],
    animationDelay: `${(index % 4) * 0.05}s`,
  } as CSSProperties;
});

/** 答对时炸开的小星星 */
function Burst() {
  return (
    <div className="burst">
      {BURST_STARS.map((style, index) => (
        <i key={index} style={style} />
      ))}
    </div>
  );
}

export function Stage() {
  const scene = useStory(currentScene);
  const part = useStory(currentPart);
  const sprites = useStory((state) => state.world.sprites);
  const line = useStory((state) => state.line);
  const flyers = useStory((state) => state.flyers);
  const counted = useStory((state) => state.counted);
  const burstTick = useStory((state) => state.burstTick);
  const landFlyer = useStory((state) => state.landFlyer);

  const visible = sprites.filter((sprite) => !sprite.hidden);
  const speaker = line && visible.find((sprite) => sprite.id === line.who);
  const speakerX = speaker?.x ?? (line && scene.anchors?.[line.who]) ?? STAGE_WIDTH / 2;

  /** 这一步已经做完时，点一下画面空白处就继续 */
  function continueIfDone(): void {
    const story = useStory.getState();
    if (story.solved) story.advance();
  }

  return (
    <>
      <div className="page-stack page-stack-a" />
      <div className="page-stack page-stack-b" />
      {/* 换一幕就换一页，纸偶重新登场 */}
      <main className="page" key={scene.id}>
        <div className="page-art" onClick={continueIfDone}>
          <img src={artUrl(scene.background)} alt="" />
        </div>

        {visible.map((sprite) => (
          <Sprite
            key={sprite.id}
            sprite={sprite}
            talking={line?.who === sprite.id}
            badge={sprite.id === scene.basket && counted > 0 ? counted : undefined}
          />
        ))}

        {flyers.map((flyer) => (
          <img
            key={flyer.key}
            className="flyer"
            src={artUrl(flyer.art)}
            alt=""
            style={
              {
                left: flyer.x,
                bottom: flyer.y,
                height: flyer.h,
                '--dx': `${flyer.dx}px`,
                '--dy': `${flyer.dy}px`,
              } as CSSProperties
            }
            onAnimationEnd={() => landFlyer(flyer.key)}
          />
        ))}

        {line && <Bubble key={`${line.who}:${line.en}`} line={line} speakerX={speakerX} />}
        <PartBanner key={part.id} scene={scene} part={part} />
        {burstTick > 0 && <Burst key={burstTick} />}
      </main>
    </>
  );
}
