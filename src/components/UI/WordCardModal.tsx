import { motion } from 'framer-motion';
import { useGameStore } from '@/stores/gameStore';
import { tts } from '@/utils/textToSpeech';

export function WordCardModal() {
  const { currentWord, hideWordCard, addScore } = useGameStore();
  
  if (!currentWord) return null;
  
  const handleClose = () => {
    addScore(5);
    hideWordCard();
  };
  
  const playWord = () => {
    tts.speakWord(currentWord.english);
  };
  
  // 获取单词对应的emoji
  const getEmoji = (wordId: string) => {
    const emojiMap: Record<string, string> = {
      taxi: '🚕',
      ambulance: '🚑',
      bicycle: '🚲',
      traffic: '🚗',
      motorway: '🛣️',
      railway: '🚂',
      passengers: '👥',
      platform: '🚉',
    };
    return emojiMap[wordId] || '📚';
  };
  
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="absolute inset-0 flex items-center justify-center p-4 bg-black/30 pointer-events-auto z-50"
      onClick={handleClose}
    >
      <motion.div
        initial={{ scale: 0.5, rotateY: -90 }}
        animate={{ scale: 1, rotateY: 0 }}
        exit={{ scale: 0.5, rotateY: 90 }}
        transition={{ type: 'spring', stiffness: 200, damping: 20 }}
        className="word-card max-w-sm w-full p-8 text-center cursor-pointer"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Emoji图标 */}
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ delay: 0.2, type: 'spring' }}
          className="text-7xl mb-4"
        >
          {getEmoji(currentWord.id)}
        </motion.div>
        
        {/* 英文单词 */}
        <motion.h2
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="game-title text-4xl mb-2 text-blue-600"
        >
          {currentWord.english}
        </motion.h2>
        
        {/* 音标 */}
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.4 }}
          className="text-gray-500 text-lg mb-2"
        >
          {currentWord.phonetic}
        </motion.p>
        
        {/* 中文翻译 */}
        <motion.p
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
          className="text-2xl text-gray-700 font-bold mb-6"
        >
          {currentWord.chinese}
        </motion.p>
        
        {/* 播放按钮 */}
        <motion.button
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.6 }}
          whileHover={{ scale: 1.1 }}
          whileTap={{ scale: 0.9 }}
          onClick={playWord}
          className="w-16 h-16 rounded-full bg-blue-500 text-white text-3xl flex items-center justify-center mx-auto mb-4 hover:bg-blue-600 transition-colors"
        >
          🔊
        </motion.button>
        
        {/* 关闭提示 */}
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.7 }}
          className="text-gray-400 text-sm"
        >
          点击任意处关闭 (+5分)
        </motion.p>
        
        {/* 新单词标记 */}
        <motion.div
          initial={{ scale: 0, rotate: -30 }}
          animate={{ scale: 1, rotate: 0 }}
          transition={{ delay: 0.4, type: 'spring' }}
          className="absolute -top-3 -right-3 bg-green-500 text-white px-3 py-1 rounded-full text-sm font-bold"
        >
          NEW! ✨
        </motion.div>
      </motion.div>
    </motion.div>
  );
}
