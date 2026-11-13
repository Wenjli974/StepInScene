import { useGameStore } from '@/stores/gameStore';
import { HUD } from './HUD';
import { DialoguePanel } from './DialoguePanel';
import { FillBlankPanel } from './FillBlankPanel';
import { GuessWordPanel } from './GuessWordPanel';
import { WordCardModal } from './WordCardModal';
import { Notification } from './Notification';
import { ScorePopup } from './ScorePopup';

export function GameUI() {
  const mode = useGameStore((state) => state.mode);
  const currentWord = useGameStore((state) => state.currentWord);
  
  return (
    <>
      {/* HUD - 始终显示 */}
      <HUD />
      
      {/* 对话面板 */}
      {mode === 'dialogue' && <DialoguePanel />}
      
      {/* 填空练习面板 */}
      {mode === 'fillblank' && <FillBlankPanel />}
      
      {/* 猜词游戏面板 */}
      {mode === 'guessword' && <GuessWordPanel />}
      
      {/* 单词卡片弹窗 */}
      {currentWord && <WordCardModal />}
      
      {/* 通知 */}
      <Notification />
      
      {/* 分数弹出 */}
      <ScorePopup />
    </>
  );
}
