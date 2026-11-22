import { useRef } from 'react';
import {
  ActIcon,
  BasketIcon,
  BulbIcon,
  CameraIcon,
  CheckIcon,
  FullscreenIcon,
  HomeIcon,
  SearchIcon,
  SpeakerIcon,
  StarIcon,
  TargetIcon,
  WalkIcon,
} from '@/components/icons';
import { marked } from '@/components/marked';
import { ChipPicture } from '@/components/TaskBar';
import { toggleFullscreen } from '@/lib/fullscreen';
import { say } from '@/lib/speech';
import { SHAKE, SHAKE_TIMING } from '@/lib/usePulse';
import { artUrl, episode, useStory } from '@/story/store';
import type { Option } from '@/story/types';
import { ActBadge, Mirror } from './Mirror';
import { controls, restartWorld, useWorld, type GuideKind } from './state';

/** 小镇上面的一层界面：清单、老师工具、底部任务条。样子和绘本模式保持一致。 */

const KINDS: Record<GuideKind, { label: string; icon: JSX.Element }> = {
  listen: { label: '听一听', icon: <SpeakerIcon /> },
  walk: { label: '走一走', icon: <WalkIcon /> },
  tap: { label: '点一点', icon: <TargetIcon /> },
  find: { label: '找一找', icon: <SearchIcon /> },
  choose: { label: '选一选', icon: <CheckIcon /> },
  count: { label: '数一数', icon: <em>123</em> },
  act: { label: '做一做', icon: <ActIcon /> },
};

/** 提示用得少就是三颗星 */
const HINTS_FOR_FULL_STARS = 2;

const HELP: Array<[string, string]> = [
  ['点地面', '走过去'],
  ['← ↑ ↓ →', '走路'],
  ['点东西', '听英语'],
  ['拖动', '转镜头'],
  ['空格', '跳一跳'],
];

export function Hud() {
  const loading = useWorld((state) => state.loading);
  const help = useWorld((state) => state.help);
  const cardOpen = useWorld((state) => state.cardOpen);
  const camera = useWorld((state) => state.camera);

  return (
    <>
      <TopBar />
      <List />
      <Tools />
      <Task />
      <Corner />
      {camera !== 'off' && <Mirror />}
      {help && !cardOpen && (
        <button
          type="button"
          className="w-help"
          title="知道了"
          onClick={() => useWorld.setState({ help: false })}
        >
          {HELP.map(([key, does]) => (
            <span key={key}>
              <kbd>{key}</kbd>
              {does}
            </span>
          ))}
        </button>
      )}
      {cardOpen && <EndingCard />}
      {loading && (
        <div className="w-loading">
          <img src={artUrl('watermelon')} alt="" />
          <b>Fruit Town</b>
          <span>水果小镇马上就到…</span>
        </div>
      )}
    </>
  );
}

function TopBar() {
  const collected = useWorld((state) => state.collected.length);
  return (
    <header className="topbar">
      <div className="title-pill">
        <span className="title-en">Fruit Town</span>
        <span className="title-zh">水果小镇 · {episode.title.zh}</span>
      </div>
      <div className="basket-pill" key={collected}>
        <BasketIcon />
        <span className="basket-count">
          {collected}/{episode.list.length}
        </span>
        <small>买到了</small>
      </div>
    </header>
  );
}

function List() {
  const shown = useWorld((state) => state.listShown);
  const collected = useWorld((state) => state.collected);
  if (!shown) return null;

  return (
    <aside className="side list">
      <h2>购物清单</h2>
      {episode.list.map((item) => {
        const got = collected.includes(item.id);
        return (
          <button
            key={item.id}
            type="button"
            className={`list-item ${got ? 'is-got' : 'is-known'}`}
            title={item.zh}
            onClick={() => say({ text: item.word })}
          >
            <img src={artUrl(item.art)} alt="" />
            <span>{item.word}</span>
            {item.count && <em>×{item.count}</em>}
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

function Tools() {
  const showZh = useStory((state) => state.showZh);
  const toggleZh = useStory((state) => state.toggleZh);
  const finished = useWorld((state) => state.finished);
  const help = useWorld((state) => state.help);
  const camera = useWorld((state) => state.camera);
  // 每动一下就重新计时：全班卡住一阵子以后，"提示"按钮会自己晃起来
  const activity = useWorld((state) => `${state.missTick}:${state.guide?.en}:${state.count?.done}`);

  return (
    <aside className="side teacher">
      <h2>老师</h2>
      <button type="button" className="tool tool-replay" onClick={() => controls.replay()} title="重听 (R)">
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
        key={activity}
        type="button"
        className="tool tool-hint"
        onClick={() => controls.hint()}
        disabled={finished}
        title="提示 (H)"
      >
        <BulbIcon />
        提示
      </button>
      <button
        type="button"
        className={`tool tool-zh ${help ? 'is-on' : ''}`}
        onClick={() => useWorld.setState({ help: !help })}
        title="怎么走路、怎么点东西"
      >
        <WalkIcon />
        玩法
      </button>
      <button
        type="button"
        className={`tool tool-camera ${camera === 'off' ? '' : 'is-on'}`}
        onClick={() => useWorld.setState({ camera: camera === 'off' ? 'starting' : 'off', cameraNote: '' })}
        title="打开摄像头和麦克风。用动作玩，说出英文再拍一下手确定。画面只在这台电脑上处理；语音识别由浏览器完成，Chrome 会把声音发给它的语音服务"
      >
        <CameraIcon />
        摄像头
      </button>
      {finished && (
        <button
          type="button"
          className="tool tool-next"
          onClick={() => useWorld.setState({ cardOpen: true })}
          title="看看得到的贴纸"
        >
          <StarIcon />
          贴纸
        </button>
      )}
    </aside>
  );
}

function Corner() {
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

/** 底部任务条：现在全班要做什么、说什么 */
function Task() {
  const guide = useWorld((state) => state.guide);
  const line = useWorld((state) => state.line);
  const ask = useWorld((state) => state.ask);
  const heard = useWorld((state) => state.heard);
  const count = useWorld((state) => state.count);
  const act = useWorld((state) => state.act);
  const missTick = useWorld((state) => state.missTick);
  if (!guide) return null;

  const kind = KINDS[guide.kind];
  return (
    <footer className="task">
      <div className={`guide is-${guide.kind}`} key={`${guide.kind}:${guide.zh}`}>
        <b>
          {kind.icon}
          {kind.label}
        </b>
        <span>{guide.zh}</span>
      </div>
      {missTick > 0 && (ask || guide.kind === 'find') && (
        <span className="miss" key={missTick}>
          再试一次 · Try again!
        </span>
      )}

      {ask ? (
        <>
          <p className="sentence">
            {ask.frame[0]}
            <span className={`slot ${ask.picked !== null ? 'is-filled' : ''}`}>
              {ask.picked !== null && ask.options[ask.picked].text}
            </span>
            {ask.frame[1]}
          </p>
          {act && <ActBadge kind={act.kind} progress={act.progress} />}
          {heard && <span className="w-heard">听到：{heard}</span>}
          <div className={ask.compact ? 'chips is-compact' : 'chips'}>
            {ask.options.map((option, index) => (
              <Chip
                key={option.text}
                option={option}
                index={index}
                picked={ask.picked}
                hinted={ask.hinted === index}
              />
            ))}
          </div>
        </>
      ) : (
        <>
          <p className="sentence">{marked(guide.kind === 'listen' && line ? line.en : guide.en)}</p>
          {act && <ActBadge kind={act.kind} progress={act.progress} />}
          {count ? (
            <ol className="numbers">
              {Array.from({ length: count.total }, (_, index) => (
                <li key={index} className={index < count.done ? 'is-on' : ''}>
                  {index + 1}
                </li>
              ))}
            </ol>
          ) : (
            <button type="button" className="chip chip-listen" onClick={() => controls.replay()}>
              <SpeakerIcon />
              再听一遍
            </button>
          )}
        </>
      )}
    </footer>
  );
}

function Chip({
  option,
  index,
  picked,
  hinted,
}: {
  option: Option;
  index: number;
  picked: number | null;
  hinted: boolean;
}) {
  const ref = useRef<HTMLButtonElement>(null);
  return (
    <button
      ref={ref}
      type="button"
      className={`chip ${picked === index ? 'is-right' : ''} ${hinted && picked === null ? 'is-hint' : ''}`}
      disabled={picked !== null && picked !== index}
      onClick={() => {
        if (picked === null && !controls.answer(index)) ref.current?.animate(SHAKE, SHAKE_TIMING);
      }}
    >
      <ChipPicture option={option} />
      <span>{option.text}</span>
    </button>
  );
}

function EndingCard() {
  const hints = useWorld((state) => state.hints);
  const toCover = useStory((state) => state.toCover);
  const stars = hints <= HINTS_FOR_FULL_STARS ? 3 : 2;

  return (
    <div className="ending-card w-ending">
      <div className="stars" aria-label={`${stars} 颗星`}>
        {[0, 1, 2].map((index) => (
          <i
            key={index}
            className={index < stars ? 'is-on' : ''}
            style={{ animationDelay: `${0.2 + index * 0.25}s` }}
          />
        ))}
      </div>
      <h1>{episode.ending.line.en}</h1>
      <p>{episode.ending.line.zh}</p>

      <div className="stickers">
        {episode.list.map((item) => (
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

      <div className="w-ending-buttons">
        <button type="button" className="chip" onClick={() => useWorld.setState({ cardOpen: false })}>
          继续逛逛
        </button>
        <button type="button" className="chip chip-plain" onClick={restartWorld}>
          再玩一次
        </button>
        <button type="button" className="chip chip-plain" onClick={toCover}>
          回到封面
        </button>
      </div>
    </div>
  );
}
