import { motion } from 'framer-motion';
import { useGameStore } from '@/stores/gameStore';
import { vocabulary } from '@/data/vocabulary';

export function HUD() {
  const score = useGameStore((state) => state.score);
  const learnedWords = useGameStore((state) => state.learnedWords);
  const completedNPCs = useGameStore((state) => state.completedNPCs);
  
  const progress = (learnedWords.length / vocabulary.length) * 100;
  
  return (
    <div className="absolute top-0 left-0 right-0 p-4 pointer-events-none">
      <div className="flex justify-between items-start">
        {/* 左上角 - 分数和进度 */}
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          className="game-panel p-4 pointer-events-auto"
        >
          {/* 分数 */}
          <div className="flex items-center gap-2 mb-3">
            <span className="text-2xl">⭐</span>
            <span className="game-title text-2xl">{score}</span>
          </div>
          
          {/* 学习进度 */}
          <div className="mb-2">
            <div className="flex justify-between text-sm text-gray-600 mb-1">
              <span>单词进度</span>
              <span>{learnedWords.length}/{vocabulary.length}</span>
            </div>
            <div className="progress-bar w-40">
              <motion.div
                className="progress-bar-fill"
                initial={{ width: 0 }}
                animate={{ width: `${progress}%` }}
              />
            </div>
          </div>
          
          {/* NPC完成 */}
          <div className="text-sm text-gray-600">
            <span>NPC对话: {completedNPCs.length}/5</span>
          </div>
        </motion.div>
        
        {/* 右上角 - 操作提示 */}
        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          className="game-panel p-3 pointer-events-auto text-sm"
        >
          <div className="text-gray-600 space-y-1">
            <div>⌨️ WASD/方向键 移动</div>
            <div>🖱️ 点击地面 移动</div>
            <div>💬 靠近NPC 点击对话</div>
          </div>
        </motion.div>
      </div>
      
      {/* 底部 - 已学单词 */}
      {learnedWords.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="absolute bottom-4 left-4 game-panel p-3 pointer-events-auto"
        >
          <div className="text-sm text-gray-600 mb-2">已学单词:</div>
          <div className="flex flex-wrap gap-2 max-w-xs">
            {learnedWords.map((wordId) => (
              <span
                key={wordId}
                className="px-2 py-1 bg-green-100 text-green-700 rounded-full text-xs font-semibold"
              >
                {wordId}
              </span>
            ))}
          </div>
        </motion.div>
      )}
    </div>
  );
}
