import { create } from 'zustand';
import type { Option } from '@/story/types';
import type { Action } from './motion/moves';

/** 小镇里界面上要显示的东西。3D 引擎往这里写，React 界面从这里读。 */

/** act 是"做一做"：对着摄像头做动作 */
export type GuideKind = 'listen' | 'walk' | 'tap' | 'find' | 'choose' | 'count' | 'act';

/** 摄像头：关着、正在打开、开着、没打开成功 */
export type CameraState = 'off' | 'starting' | 'on' | 'failed';

/** 要对着摄像头做的动作：原地踏步，或者做一下就算数的那几个 */
export type ActKind = 'walk' | Action;

/** 现在该做什么：任务的种类、英文的一句话、中文的做法 */
export interface Guide {
  kind: GuideKind;
  en: string;
  zh: string;
}

export interface Spoken {
  who: string;
  en: string;
  zh: string;
}

/** 正在等全班回答的一道选择题 */
export interface Ask {
  frame: [string, string];
  options: Option[];
  /** 选对的那一项 */
  picked: number | null;
  /** 提示时亮起来的那一项 */
  hinted: number | null;
  /** 选项很多，按钮要小一点 */
  compact: boolean;
}

interface WorldState {
  loading: boolean;
  /** 爸爸已经把购物清单拿出来了 */
  listShown: boolean;
  guide: Guide | null;
  line: Spoken | null;
  ask: Ask | null;
  count: { done: number; total: number } | null;
  /** 正在等全班做的动作，以及做到了多少（0–1） */
  act: { kind: ActKind; progress: number } | null;
  /** 麦克风刚听到的话；空字符串表示还没听到 */
  heard: string;
  collected: string[];
  hints: number;
  missTick: number;
  /** 还在显示操作说明 */
  help: boolean;
  finished: boolean;
  /** 结尾的贴纸卡片开着 */
  cardOpen: boolean;
}

const FRESH: WorldState = {
  loading: true,
  listShown: false,
  guide: null,
  line: null,
  ask: null,
  count: null,
  act: null,
  heard: '',
  collected: [],
  hints: 0,
  missTick: 0,
  help: false,
  finished: false,
  cardOpen: false,
};

/** 重新开始故事时不变的东西：第几次开始，以及摄像头的状态 */
interface Lasting {
  session: number;
  camera: CameraState;
  /** 摄像头没打开成功的原因 */
  cameraNote: string;
  /** 摄像头里看到人了 */
  seen: boolean;
  /** 麦克风：关着、正在听、没打开成功 */
  mic: 'off' | 'on' | 'failed';
  /** 麦克风没打开成功的原因 */
  micNote: string;
}

export const useWorld = create<WorldState & Lasting>(() => ({
  ...FRESH,
  session: 0,
  camera: 'off',
  cameraNote: '',
  seen: false,
  mic: 'off',
  micNote: '',
}));

export function resetWorld(): void {
  useWorld.setState(FRESH);
}

/** 重新开始：换一个 session，整个 3D 场景会重建 */
export function restartWorld(): void {
  useWorld.setState((state) => ({ ...FRESH, session: state.session + 1 }));
}

/** 界面上的按钮通过这里告诉引擎。引擎启动时把自己的方法挂上来。 */
export const controls = {
  /** 返回是否选对 */
  answer: (_option: number): boolean => false,
  hint: (): void => {},
  replay: (): void => {},
};

export function releaseControls(): void {
  controls.answer = () => false;
  controls.hint = () => {};
  controls.replay = () => {};
}
