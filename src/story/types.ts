/** 一句台词。英文里用 *星号* 包住的词会被高亮，朗读时星号会被去掉。 */
export interface Line {
  who: string;
  en: string;
  zh: string;
}

export interface Bilingual {
  en: string;
  zh: string;
}

/**
 * 舞台上的一个纸偶。坐标以书页内侧为准（1208 x 680）：
 * x 是中心点离左边的距离，y 是底边离书页底部的距离，h 是图片高度。
 */
export interface SpriteDef {
  id: string;
  /** 图片名，对应 public/art/<本集目录>/<art>.png */
  art: string;
  x: number;
  y: number;
  h: number;
  z?: number;
  hidden?: boolean;
  /** 做成一张闪卡：白底卡片，下面带一行字 */
  card?: boolean;
  caption?: string;
  /** 随时点它都会读出来的词 */
  word?: string;
}

export type SpritePatch = Partial<Omit<SpriteDef, 'id'>>;

/** 一步完成（或开始）时舞台和清单发生的变化 */
export interface Effect {
  show?: string[];
  hide?: string[];
  set?: Record<string, SpritePatch>;
  /** 这些纸偶飞进篮子后消失 */
  toBasket?: string[];
  /** 清单上的词变成"认识了" */
  learn?: string[];
  /** 清单上的东西变成"买到了" */
  collect?: string[];
}

interface StepBase {
  /** 这一步开始时气泡里的话 */
  line: Line;
  /** 这一步开始时发生的变化 */
  enter?: Effect;
  /** 这一步完成时发生的变化 */
  effect?: Effect;
  /** 写给老师看的课堂提示 */
  tip?: string;
}

/** 听一句话，老师按"下一步"继续 */
export interface SayStep extends StepBase {
  kind: 'say';
}

export interface TapTarget {
  sprite: string;
  line?: Line;
  effect?: Effect;
}

/** 在画面里找到并点中所有目标 */
export interface TapStep extends StepBase {
  kind: 'tap';
  /** en 是任务条上的大字，zh 是给全班看的做法说明 */
  prompt: Bilingual;
  targets: TapTarget[];
  /** 目标一开始就标出来（不需要"找"的时候用） */
  guided?: boolean;
}

export interface Option {
  text: string;
  correct?: boolean;
  /** 选错时角色的反应；不写就只读出这个词 */
  reply?: Line;
  place?: 'in' | 'on' | 'under';
  color?: string;
  digit?: number;
  art?: string;
}

/** 帮角色把一句话补完整 */
export interface ChooseStep extends StepBase {
  kind: 'choose';
  /** 说出这句话的角色 */
  who: string;
  /** 空格前后的文字 */
  frame: [string, string];
  /** 整句的中文 */
  zh: string;
  options: Option[];
  /** 这道题问的是哪个纸偶，它会闪星星 */
  about?: string;
}

/** 点一次数一个，数到 total 为止 */
export interface CountStep extends StepBase {
  kind: 'count';
  /** en 是任务条上的大字，zh 是给全班看的做法说明 */
  prompt: Bilingual;
  /** 被点的纸偶 */
  source: string;
  /** 每点一次飞进篮子的图片 */
  item: string;
  total: number;
  doneLine: Line;
}

export type Step = SayStep | TapStep | ChooseStep | CountStep;

/** 一幕里的一个小节。有标题的小节会出现在顶栏上，可以直接跳过去。 */
export interface Part {
  id: string;
  title?: Bilingual;
  /** 小节的图标 */
  art?: string;
  steps: Step[];
}

export interface Scene {
  id: string;
  /** 顶栏上这一幕的名字 */
  title: string;
  /** 背景图文件名 */
  background: string;
  sprites: SpriteDef[];
  /** 哪个纸偶是篮子（数数时东西飞向它） */
  basket?: string;
  /** 画在背景里、没有纸偶的角色，气泡指向这个横坐标 */
  anchors?: Record<string, number>;
  parts: Part[];
}

export interface CastMember {
  name: string;
  /** 朗读音调，1 为正常 */
  pitch: number;
  color: string;
}

export interface ListItem {
  id: string;
  word: string;
  zh: string;
  art: string;
  count?: number;
}

export interface Episode {
  id: string;
  title: Bilingual;
  subtitle: string;
  /** 图片目录，相对 public/ */
  artDir: string;
  cast: Record<string, CastMember>;
  /** 左侧清单，同时也是这一集的生词表 */
  list: ListItem[];
  cover: {
    background: string;
    sprites: SpriteDef[];
  };
  ending: {
    background: string;
    sprites: SpriteDef[];
    line: Bilingual;
  };
  scenes: Scene[];
}
