// 单词数据类型
export interface Word {
  id: string;
  english: string;
  chinese: string;
  phonetic: string;
  category: 'transport' | 'place' | 'people';
  imageUrl?: string;
}

// NPC配置类型
export interface NPCConfig {
  id: string;
  name: string;
  nameCn: string;
  modelType: 'police' | 'clown' | 'tourist' | 'businessman' | 'student';
  position: [number, number, number];
  rotation: number;
  color: string;
  interactionType: 'dialogue' | 'fillblank' | 'guessword';
  dialogues: Dialogue[];
  relatedWords: string[];
}

// 对话类型
export interface Dialogue {
  id: string;
  speaker: 'npc' | 'player' | 'system';
  text: string;
  translation?: string;
  options?: DialogueOption[];
  nextDialogueId?: string;
  type?: 'greeting' | 'question' | 'response' | 'farewell';
}

// 对话选项
export interface DialogueOption {
  id: string;
  text: string;
  isCorrect: boolean;
  feedback?: string;
  nextDialogueId?: string;
}

// 填空题类型
export interface FillBlankQuestion {
  id: string;
  sentence: string;
  answer: string;
  hint?: string;
  imageHint?: string;
  wordId: string;
}

// 猜词题类型
export interface GuessWordQuestion {
  id: string;
  description: string;
  descriptionCn: string;
  answer: string;
  acceptableAnswers: string[];
  wordId: string;
}

// 游戏状态类型
export type GameMode = 'explore' | 'dialogue' | 'fillblank' | 'guessword';

export interface GameState {
  mode: GameMode;
  activeNPCId: string | null;
  currentDialogueId: string | null;
  score: number;
  learnedWords: string[];
  completedNPCs: string[];
}

// 玩家状态
export interface PlayerState {
  position: [number, number, number];
  rotation: number;
  isMoving: boolean;
}

// UI状态
export interface UIState {
  showTutorial: boolean;
  showWordCard: boolean;
  currentWord: Word | null;
  notification: string | null;
  scorePopup: { score: number; x: number; y: number } | null;
}

// 场景区域类型
export type SceneArea = 'road' | 'platform' | 'grass';

// 交通工具类型
export interface VehicleConfig {
  id: string;
  type: 'taxi' | 'ambulance' | 'car' | 'bicycle' | 'train';
  position: [number, number, number];
  rotation: number;
  wordId: string;
}
