import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { localJudge } from '@/lib/judge';
import { hush, say, type Utterance } from '@/lib/speech';
import { applyEffect, flatten, worldAt, type World } from './engine';
import { fruitShopping } from './episodes/fruitShopping';
import type { Line, Part, Scene, SpriteDef, Step } from './types';

export const episode = fruitShopping;
export const steps = flatten(episode);

const NUMBER_WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
const FLYER_HEIGHT = 84;
const EMPTY_WORLD: World = { sprites: [], known: [], collected: [] };

/** 自动翻页：一句话读完、或者任务做对并读完之后，停这么久再进入下一步 */
const PAUSE_AFTER_LINE = 1500;
const PAUSE_AFTER_TASK = 1800;

/** 正在飞向篮子的一件东西。x、y 是起点（中心），dx、dy 是到篮子的屏幕位移。 */
export interface Flyer {
  key: number;
  art: string;
  x: number;
  y: number;
  h: number;
  dx: number;
  dy: number;
}

/** 正在等着自动翻页：还要等多久，以及这是第几次等待（用来重新播放进度动画） */
export interface Wait {
  ms: number;
  tick: number;
}

/** world 是可以自由走动的 3D 小镇，其余三个是绘本模式 */
export type Phase = 'cover' | 'story' | 'ending' | 'world';

interface StoryState {
  phase: Phase;
  index: number;
  world: World;
  line: Line | null;
  /** 这一步里已经点中的目标 */
  tapped: string[];
  counted: number;
  /** 选对的选项下标 */
  picked: number | null;
  solved: boolean;
  /** 这一步用过提示 */
  hinted: boolean;
  /** 整个故事用了几次提示 */
  hints: number;
  hintTick: number;
  burstTick: number;
  landTick: number;
  /** 这一步里点错、选错了几次 */
  missTick: number;
  flyers: Flyer[];
  wait: Wait | null;
  showZh: boolean;
  /** 做完一步后自动进入下一步 */
  auto: boolean;

  start(): void;
  /** 进入 3D 小镇 */
  enterWorld(): void;
  /** 下一步；没做完也可以按，相当于跳过 */
  advance(): void;
  back(): void;
  /** 跳到某一幕（的某个小节）开头 */
  jumpTo(scene: number, part?: number): void;
  toCover(): void;
  tapSprite(id: string): void;
  /** 返回是否选对 */
  choose(option: number): boolean;
  answerFreely(text: string): Promise<boolean>;
  hint(): void;
  replay(): void;
  toggleZh(): void;
  toggleAuto(): void;
  landFlyer(key: number): void;
}

let flyerKey = 0;
let waitTick = 0;
let advanceTimer = 0;
/** 当前这一步的话还没读完 */
let narrating = false;

function flyTo(basket: SpriteDef, from: SpriteDef, art: string): Flyer {
  const x = from.x;
  const y = from.y + from.h / 2;
  return {
    key: ++flyerKey,
    art,
    x,
    y,
    h: Math.min(from.h, FLYER_HEIGHT),
    dx: basket.x - x,
    dy: y - (basket.y + basket.h / 2), // 屏幕上向下为正
  };
}

/** 让这些纸偶从现在的位置飞向篮子 */
function flyersFor(ids: string[] | undefined, sprites: SpriteDef[], scene: Scene): Flyer[] {
  const basket = sprites.find((sprite) => sprite.id === scene.basket);
  if (!ids || !basket) return [];
  return sprites
    .filter((sprite) => ids.includes(sprite.id) && !sprite.hidden)
    .map((sprite) => flyTo(basket, sprite, sprite.art));
}

export const useStory = create<StoryState>()(
  persist(
    (set, get) => {
      function cancelAdvance(): void {
        window.clearTimeout(advanceTimer);
        if (get().wait) set({ wait: null });
      }

      /** 这一步做完了、话也读完了：自动模式下停一小会儿就翻页 */
      function scheduleAdvance(): void {
        cancelAdvance();
        const state = get();
        if (!state.auto || state.phase !== 'story' || !state.solved) return;
        const ms = currentStep(state).kind === 'say' ? PAUSE_AFTER_LINE : PAUSE_AFTER_TASK;
        set({ wait: { ms, tick: ++waitTick } });
        advanceTimer = window.setTimeout(() => get().advance(), ms);
      }

      /** 故事里所有的朗读都走这里：读的时候不翻页，读完再决定要不要翻 */
      function narrate(...parts: Utterance[]): void {
        cancelAdvance();
        narrating = true;
        void say(...parts).then((finished) => {
          if (!finished) return; // 被后面的朗读打断了，由后面那次负责
          narrating = false;
          scheduleAdvance();
        });
      }

      function spoken(line: Line): Utterance {
        return { text: line.en, pitch: episode.cast[line.who]?.pitch, zh: line.zh };
      }

      /** 进入第 index 步。animate 为真时，开场效果里飞向篮子的东西会真的飞一下。 */
      function enter(index: number, animate: boolean): void {
        const { scene, step } = steps[index];
        const before = get();
        const sameScene = before.phase === 'story' && steps[before.index].scene === scene;
        const flyers =
          animate && sameScene
            ? flyersFor(step.enter?.toBasket, before.world.sprites, episode.scenes[scene])
            : [];
        set({
          phase: 'story',
          index,
          world: worldAt(episode, steps, index),
          line: step.line,
          tapped: [],
          counted: 0,
          picked: null,
          solved: step.kind === 'say',
          hinted: false,
          burstTick: 0,
          missTick: 0,
          flyers,
        });
        narrate(spoken(step.line));
      }

      return {
        phase: 'cover',
        index: 0,
        world: EMPTY_WORLD,
        line: null,
        tapped: [],
        counted: 0,
        picked: null,
        solved: false,
        hinted: false,
        hints: 0,
        hintTick: 0,
        burstTick: 0,
        landTick: 0,
        missTick: 0,
        flyers: [],
        wait: null,
        showZh: true,
        auto: true,

        start() {
          set({ hints: 0 });
          enter(0, false);
        },

        enterWorld() {
          cancelAdvance();
          hush();
          set({ phase: 'world', world: EMPTY_WORLD, line: null, flyers: [] });
        },

        advance() {
          const { phase, index } = get();
          if (phase === 'cover') {
            get().start();
          } else if (phase === 'story' && index < steps.length - 1) {
            enter(index + 1, true);
          } else if (phase === 'story') {
            cancelAdvance();
            set({
              phase: 'ending',
              world: { ...get().world, collected: episode.list.map((item) => item.id) },
              flyers: [],
            });
            void say({ text: episode.ending.line.en });
          }
        },

        back() {
          const { phase, index } = get();
          if (phase === 'story' && index > 0) enter(index - 1, false);
        },

        jumpTo(scene, part = 0) {
          enter(
            steps.findIndex((entry) => entry.scene === scene && entry.part === part),
            false,
          );
        },

        toCover() {
          cancelAdvance();
          hush();
          set({ phase: 'cover', world: EMPTY_WORLD, line: null, flyers: [] });
        },

        tapSprite(id) {
          const state = get();
          if (state.phase !== 'story') return;
          const { scene, step } = steps[state.index];
          const sprite = state.world.sprites.find((candidate) => candidate.id === id);
          if (!sprite) return;

          if (!state.solved && step.kind === 'tap') {
            const target = step.targets.find((candidate) => candidate.sprite === id);
            if (target && !state.tapped.includes(id)) {
              const tapped = [...state.tapped, id];
              const solved = tapped.length === step.targets.length;
              let world = applyEffect(state.world, target.effect);
              if (solved) world = applyEffect(world, step.effect);
              const line = target.line ?? state.line;
              set({
                world,
                tapped,
                line,
                solved,
                burstTick: solved ? state.burstTick + 1 : state.burstTick,
              });
              if (line) narrate(spoken(line));
              return;
            }
          }

          if (!state.solved && step.kind === 'count' && id === step.source) {
            const counted = state.counted + 1;
            const solved = counted === step.total;
            const basket = state.world.sprites.find(
              (candidate) => candidate.id === episode.scenes[scene].basket,
            );
            const flyers = basket ? [...state.flyers, flyTo(basket, sprite, step.item)] : state.flyers;
            const number = { text: `${NUMBER_WORDS[counted]}!` };
            if (solved) {
              set({
                counted,
                flyers,
                solved,
                world: applyEffect(state.world, step.effect),
                line: step.doneLine,
                burstTick: state.burstTick + 1,
              });
              narrate(number, spoken(step.doneLine));
            } else {
              set({ counted, flyers });
              narrate(number);
            }
            return;
          }

          // 点到了别的东西：读出它的名字；正在"找一找"的话算没找对
          if (!state.solved && step.kind === 'tap' && !step.guided) {
            set({ missTick: state.missTick + 1 });
          }
          if (sprite.word) narrate({ text: sprite.word });
        },

        choose(option) {
          const state = get();
          const { scene, step } = steps[state.index];
          if (state.phase !== 'story' || step.kind !== 'choose' || state.solved) return true;

          const chosen = step.options[option];
          if (!chosen.correct) {
            if (chosen.reply) {
              set({ line: chosen.reply, missTick: state.missTick + 1 });
              narrate(spoken(chosen.reply));
            } else {
              set({ missTick: state.missTick + 1 });
              narrate({ text: chosen.text });
            }
            return false;
          }

          const line: Line = {
            who: step.who,
            en: `${step.frame[0]}*${chosen.text}*${step.frame[1]}`,
            zh: step.zh,
          };
          set({
            picked: option,
            solved: true,
            line,
            world: applyEffect(state.world, step.effect),
            flyers: [
              ...state.flyers,
              ...flyersFor(step.effect?.toBasket, state.world.sprites, episode.scenes[scene]),
            ],
            burstTick: state.burstTick + 1,
          });
          narrate(spoken(line));
          return true;
        },

        async answerFreely(text) {
          const { step } = steps[get().index];
          if (step.kind !== 'choose') return false;
          const option = await localJudge.pick(text, {
            frame: step.frame,
            options: step.options.map((candidate) => candidate.text),
          });
          return option !== null && get().choose(option);
        },

        hint() {
          const state = get();
          if (state.phase !== 'story' || state.solved) return;
          set({ hinted: true, hints: state.hints + 1, hintTick: state.hintTick + 1 });
        },

        replay() {
          const { line } = get();
          if (line) narrate(spoken(line));
        },

        toggleZh() {
          set({ showZh: !get().showZh });
        },

        toggleAuto() {
          const auto = !get().auto;
          set({ auto });
          if (!auto) cancelAdvance();
          else if (!narrating) scheduleAdvance();
        },

        landFlyer(key) {
          set({
            flyers: get().flyers.filter((flyer) => flyer.key !== key),
            landTick: get().landTick + 1,
          });
        },
      };
    },
    {
      name: 'enggame-settings',
      // 只记住老师的偏好；故事每次都从封面开始，顶栏可以直接跳到任意一幕
      partialize: (state) => ({ showZh: state.showZh, auto: state.auto }),
    },
  ),
);

type Progress = Pick<StoryState, 'phase' | 'index' | 'tapped' | 'solved' | 'hinted'>;

export function currentStep(state: Pick<StoryState, 'index'>): Step {
  return steps[state.index].step;
}

export function currentScene(state: Pick<StoryState, 'index'>): Scene {
  return episode.scenes[steps[state.index].scene];
}

export function currentPart(state: Pick<StoryState, 'index'>): Part {
  return currentScene(state).parts[steps[state.index].part];
}

/** 这个纸偶现在是不是该闪星星，招呼大家看它 */
export function isCalling(state: Progress, id: string): boolean {
  if (state.phase !== 'story' || state.solved) return false;
  const step = currentStep(state);
  switch (step.kind) {
    case 'tap':
      return (
        (step.guided || state.hinted) &&
        !state.tapped.includes(id) &&
        step.targets.some((target) => target.sprite === id)
      );
    case 'count':
      return step.source === id;
    case 'choose':
      return step.about === id;
    case 'say':
      return false;
  }
}

/** 这个纸偶头上要不要挂"点我"的牌子：要数的那一箱，或者下一个该点的目标 */
export function isPointedAt(state: Progress, id: string): boolean {
  if (state.phase !== 'story' || state.solved) return false;
  const step = currentStep(state);
  if (step.kind === 'count') return step.source === id;
  if (step.kind === 'tap' && (step.guided || state.hinted)) {
    return step.targets.find((target) => !state.tapped.includes(target.sprite))?.sprite === id;
  }
  return false;
}

/** 按"提示"时要跳一跳的纸偶：还没点中的目标，或者要数的那一箱 */
export function isHintTarget(state: Progress, id: string): boolean {
  if (state.phase !== 'story' || state.solved || !state.hinted) return false;
  const step = currentStep(state);
  if (step.kind === 'tap') {
    return !state.tapped.includes(id) && step.targets.some((target) => target.sprite === id);
  }
  return step.kind === 'count' && step.source === id;
}

export function artUrl(file: string): string {
  const name = file.includes('.') ? file : `${file}.png`;
  return `${import.meta.env.BASE_URL}${episode.artDir}/${name}`;
}
