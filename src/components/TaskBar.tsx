import { useRef, useState, type FormEvent, type ReactNode } from 'react';
import { HOP, HOP_TIMING, SHAKE, SHAKE_TIMING, usePulse } from '@/lib/usePulse';
import { artUrl, currentStep, episode, useStory } from '@/story/store';
import type { ChooseStep, CountStep, Option, TapStep } from '@/story/types';
import {
  CheckIcon,
  PencilIcon,
  PlaceIcon,
  SearchIcon,
  SpeakerIcon,
  StarIcon,
  TargetIcon,
} from './icons';
import { marked } from './marked';

/** 任务的种类：决定提示条的颜色、图标和名字 */
const KINDS = {
  listen: { label: '听一听', icon: <SpeakerIcon /> },
  tap: { label: '点一点', icon: <TargetIcon /> },
  find: { label: '找一找', icon: <SearchIcon /> },
  choose: { label: '选一选', icon: <CheckIcon /> },
  count: { label: '数一数', icon: <em>123</em> },
  done: { label: '真棒', icon: <StarIcon /> },
};

type Kind = keyof typeof KINDS;

/** 底部任务条：这一步全班要做什么、说什么 */
export function TaskBar() {
  const index = useStory((state) => state.index);
  const step = useStory(currentStep);

  // 每一步都是全新的任务条，提示条会重新弹出来
  switch (step.kind) {
    case 'say':
      return <SayTask key={index} />;
    case 'tap':
      return <TapTask key={index} step={step} />;
    case 'choose':
      return <ChooseTask key={index} step={step} />;
    case 'count':
      return <CountTask key={index} step={step} />;
  }
}

/**
 * 任务条的外框。上沿挂着一条提示：这是什么任务、具体怎么做；
 * 做对以后换成"真棒"，并说明接下来会发生什么。
 */
function Task({ kind, how, children }: { kind: Kind; how: string; children: ReactNode }) {
  const solved = useStory((state) => state.solved);
  const auto = useStory((state) => state.auto);
  const missTick = useStory((state) => state.missTick);

  const finished = solved && kind !== 'listen';
  const shown = finished ? 'done' : kind;
  const text = !finished ? how : auto ? '马上进入下一步…' : '点一下画面，或按"下一步"继续';

  return (
    <footer className="task">
      <div className={`guide is-${shown}`} key={shown}>
        <b>
          {KINDS[shown].icon}
          {KINDS[shown].label}
        </b>
        <span>{text}</span>
      </div>
      {missTick > 0 && !solved && (
        <span className="miss" key={missTick}>
          再试一次 · Try again!
        </span>
      )}
      {children}
    </footer>
  );
}

function Done() {
  return (
    <span className="task-done">
      <CheckIcon />
      Great!
    </span>
  );
}

function SayTask() {
  const line = useStory((state) => state.line);
  const replay = useStory((state) => state.replay);
  const auto = useStory((state) => state.auto);
  const name = line ? episode.cast[line.who].name : '';
  const how = `听 ${name} 说，全班跟着说一遍`;
  return (
    <Task kind="listen" how={auto ? how : `${how}，再点一下画面继续`}>
      <p className="sentence">{line && marked(line.en)}</p>
      <button type="button" className="chip chip-listen" onClick={replay}>
        <SpeakerIcon />
        再听一遍
      </button>
    </Task>
  );
}

function TapTask({ step }: { step: TapStep }) {
  const tapped = useStory((state) => state.tapped);
  const solved = useStory((state) => state.solved);
  return (
    <Task kind={step.guided ? 'tap' : 'find'} how={step.prompt.zh}>
      <p className="sentence">{step.prompt.en}</p>
      {solved ? (
        <Done />
      ) : (
        step.targets.length > 1 && (
          <div className="dots">
            {step.targets.map((target) => (
              <i key={target.sprite} className={tapped.includes(target.sprite) ? 'is-on' : ''} />
            ))}
          </div>
        )
      )}
    </Task>
  );
}

function CountTask({ step }: { step: CountStep }) {
  const counted = useStory((state) => state.counted);
  return (
    <Task kind="count" how={step.prompt.zh}>
      <p className="sentence">{step.prompt.en}</p>
      <ol className="numbers">
        {Array.from({ length: step.total }, (_, index) => (
          <li key={index} className={index < counted ? 'is-on' : ''}>
            {index + 1}
          </li>
        ))}
      </ol>
    </Task>
  );
}

/** 选项按钮上的小图：位置示意、颜色、数字或者图片 */
export function ChipPicture({ option }: { option: Option }) {
  if (option.place) return <PlaceIcon place={option.place} />;
  if (option.color) return <i className="chip-dot" style={{ background: option.color }} />;
  if (option.digit !== undefined) return <i className="chip-digit">{option.digit}</i>;
  if (option.art) return <img src={artUrl(option.art)} alt="" />;
  return null;
}

function Chip({ option, index }: { option: Option; index: number }) {
  const ref = useRef<HTMLButtonElement>(null);
  const choose = useStory((state) => state.choose);
  const picked = useStory((state) => state.picked);
  const hintTick = useStory((state) =>
    option.correct && state.hinted && !state.solved ? state.hintTick : 0,
  );
  usePulse(ref, hintTick, HOP, HOP_TIMING);

  return (
    <button
      ref={ref}
      type="button"
      className={`chip ${picked === index ? 'is-right' : ''} ${hintTick > 0 ? 'is-hint' : ''}`}
      disabled={picked !== null && picked !== index}
      onClick={() => {
        if (!choose(index)) ref.current?.animate(SHAKE, SHAKE_TIMING);
      }}
    >
      <ChipPicture option={option} />
      <span>{option.text}</span>
    </button>
  );
}

function ChooseTask({ step }: { step: ChooseStep }) {
  const picked = useStory((state) => state.picked);
  const answerFreely = useStory((state) => state.answerFreely);
  const [typing, setTyping] = useState(false);
  const [draft, setDraft] = useState('');
  const formRef = useRef<HTMLFormElement>(null);
  const name = episode.cast[step.who].name;

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (await answerFreely(draft)) {
      setTyping(false);
    } else {
      formRef.current?.animate(SHAKE, SHAKE_TIMING);
    }
  }

  return (
    <Task kind="choose" how={`帮 ${name} 回答：选一个词，填进空格里`}>
      <p className="sentence">
        {step.frame[0]}
        <span className={`slot ${picked !== null ? 'is-filled' : ''}`}>
          {picked !== null && step.options[picked].text}
        </span>
        {step.frame[1]}
      </p>

      <div className="chips">
        {step.options.map((option, index) => (
          <Chip key={option.text} option={option} index={index} />
        ))}
        <button
          type="button"
          className="chip chip-free"
          title="自己说：输入英文来回答（以后这里接 AI 对话）"
          aria-label="自己说"
          disabled={picked !== null}
          onClick={() => setTyping(!typing)}
        >
          <PencilIcon />
        </button>
      </div>

      {typing && picked === null && (
        <form ref={formRef} className="free" onSubmit={submit}>
          <input
            autoFocus
            value={draft}
            placeholder="自己说一说，输入英文后回车"
            onChange={(event) => setDraft(event.target.value)}
          />
          <button type="submit" className="chip">
            OK
          </button>
        </form>
      )}
    </Task>
  );
}
