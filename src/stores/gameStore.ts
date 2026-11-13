import { create } from 'zustand';
import { GameMode, Word } from '@/types';
import { vocabulary } from '@/data/vocabulary';

interface GameStore {
  // 游戏模式
  mode: GameMode;
  setMode: (mode: GameMode) => void;
  
  // 当前交互的NPC
  activeNPCId: string | null;
  setActiveNPC: (id: string | null) => void;
  
  // 对话状态
  currentDialogueId: string | null;
  setCurrentDialogue: (id: string | null) => void;
  
  // 分数
  score: number;
  addScore: (points: number) => void;
  
  // 已学习的单词
  learnedWords: string[];
  addLearnedWord: (wordId: string) => void;
  
  // 已完成的NPC
  completedNPCs: string[];
  completeNPC: (npcId: string) => void;
  
  // 当前显示的单词卡片
  currentWord: Word | null;
  showWordCard: (wordId: string) => void;
  hideWordCard: () => void;
  
  // 通知消息
  notification: string | null;
  showNotification: (message: string) => void;
  clearNotification: () => void;
  
  // 分数弹出
  scorePopup: { score: number; id: number } | null;
  showScorePopup: (score: number) => void;
  
  // 游戏是否已开始
  gameStarted: boolean;
  startGame: () => void;
  
  // 重置游戏
  resetGame: () => void;
}

let popupIdCounter = 0;

export const useGameStore = create<GameStore>((set, get) => ({
  mode: 'explore',
  setMode: (mode) => set({ mode }),
  
  activeNPCId: null,
  setActiveNPC: (id) => set({ activeNPCId: id }),
  
  currentDialogueId: null,
  setCurrentDialogue: (id) => set({ currentDialogueId: id }),
  
  score: 0,
  addScore: (points) => {
    set((state) => ({ score: state.score + points }));
    get().showScorePopup(points);
  },
  
  learnedWords: [],
  addLearnedWord: (wordId) => {
    set((state) => {
      if (state.learnedWords.includes(wordId)) return state;
      return { learnedWords: [...state.learnedWords, wordId] };
    });
  },
  
  completedNPCs: [],
  completeNPC: (npcId) => {
    set((state) => {
      if (state.completedNPCs.includes(npcId)) return state;
      return { completedNPCs: [...state.completedNPCs, npcId] };
    });
  },
  
  currentWord: null,
  showWordCard: (wordId) => {
    const word = vocabulary.find(w => w.id === wordId);
    if (word) {
      set({ currentWord: word });
      get().addLearnedWord(wordId);
    }
  },
  hideWordCard: () => set({ currentWord: null }),
  
  notification: null,
  showNotification: (message) => {
    set({ notification: message });
    setTimeout(() => {
      set({ notification: null });
    }, 3000);
  },
  clearNotification: () => set({ notification: null }),
  
  scorePopup: null,
  showScorePopup: (score) => {
    const id = ++popupIdCounter;
    set({ scorePopup: { score, id } });
    setTimeout(() => {
      set((state) => 
        state.scorePopup?.id === id ? { scorePopup: null } : state
      );
    }, 1000);
  },
  
  gameStarted: false,
  startGame: () => set({ gameStarted: true }),
  
  resetGame: () => set({
    mode: 'explore',
    activeNPCId: null,
    currentDialogueId: null,
    score: 0,
    learnedWords: [],
    completedNPCs: [],
    currentWord: null,
    notification: null,
    scorePopup: null,
  }),
}));
