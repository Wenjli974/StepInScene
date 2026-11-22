import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { ActorId, Bilingual, Choice, HeroId, Line, Task } from './types';

export interface BubbleState extends Line {
  /** 每句台词一个新的 key，气泡据此重新播放出现动画 */
  key: number;
}

export interface ChoiceState {
  key: number;
  who: ActorId;
  /** 句子里空格前后的部分 */
  frame: [string, string];
  zh: string;
  options: Choice[];
  /** 已经试过的错误选项 */
  tried: number[];
  /** 选对的那一项；选对以后句子会补全 */
  answer: number | null;
}

export interface LabelState {
  key: number;
  /** 标签跟着哪样东西 */
  thing: string;
  word: Bilingual;
}

export type Phase = 'title' | 'play' | 'finale';

interface WorldState {
  /** 3D 世界加载好了 */
  ready: boolean;
  phase: Phase;
  hero: HeroId;
  showZh: boolean;

  bubble: BubbleState | null;
  task: Task | null;
  choice: ChoiceState | null;
  counting: { n: number; total: number } | null;
  /** 购物清单已经亮出了几张卡片 */
  listShown: number;
  /** 已经买到的清单项 */
  got: string[];
  labels: LabelState[];
  /** 点过、听过的单词 */
  words: string[];
  /** 每点错一次加一，界面据此闪一下"再试一次" */
  missTick: number;
  hints: number;
  bookOpen: boolean;

  toggleZh(): void;
  toggleBook(): void;
}

export const useWorld = create<WorldState>()(
  persist(
    (set) => ({
      ready: false,
      phase: 'title',
      hero: 'jim',
      showZh: true,

      bubble: null,
      task: null,
      choice: null,
      counting: null,
      listShown: 0,
      got: [],
      labels: [],
      words: [],
      missTick: 0,
      hints: 0,
      bookOpen: false,

      toggleZh: () => set((state) => ({ showZh: !state.showZh })),
      toggleBook: () => set((state) => ({ bookOpen: !state.bookOpen })),
    }),
    {
      name: 'enggame-world',
      partialize: (state) => ({ showZh: state.showZh }),
    },
  ),
);

/** 一局开始时要清空的进度 */
export const FRESH_RUN = {
  bubble: null,
  task: null,
  choice: null,
  counting: null,
  listShown: 0,
  got: [] as string[],
  labels: [] as LabelState[],
  missTick: 0,
  hints: 0,
  bookOpen: false,
};
