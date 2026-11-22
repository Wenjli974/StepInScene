/** 3D 世界里用到的内容类型 */

export interface Bilingual {
  en: string;
  zh: string;
}

export type ActorId = 'jim' | 'jenny' | 'dad' | 'mum' | 'keeper';
export type HeroId = 'jim' | 'jenny';

/** 一句台词。en 里用 *星号* 标出要突出的词 */
export interface Line extends Bilingual {
  who: ActorId;
}

export interface CastMember {
  name: string;
  zh: string;
  /** 朗读音调，用来区分角色 */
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

/** 选择题的一个选项 */
export interface Choice {
  text: string;
  correct?: boolean;
  /** 选错时角色的回应；没有就只是晃一晃 */
  reply?: Line;
  color?: string;
  digit?: number;
  art?: string;
  place?: 'in' | 'on' | 'under';
}

/** 世界里一张立着的贴纸（水果、箱子等） */
export interface PropDef {
  id: string;
  art: string;
  /** x 向右，y 向上，z 朝向镜头；y 是贴纸底边的高度 */
  at: [number, number, number];
  /** 贴纸高度 */
  h: number;
  word?: Bilingual;
  hidden?: boolean;
}

export type TaskKind = 'go' | 'find' | 'count' | 'buy' | 'free';

export interface Task {
  kind: TaskKind;
  prompt: Bilingual;
}
