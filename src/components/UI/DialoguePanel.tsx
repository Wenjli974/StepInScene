import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useGameStore } from '@/stores/gameStore';
import { getNPCById } from '@/data/npcConfig';
import { Dialogue, DialogueOption } from '@/types';
import { tts } from '@/utils/textToSpeech';

export function DialoguePanel() {
  const { 
    activeNPCId, 
    currentDialogueId, 
    setCurrentDialogue, 
    setMode, 
    setActiveNPC,
    addScore,
    addLearnedWord,
    completeNPC,
    showNotification 
  } = useGameStore();
  
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [showFeedback, setShowFeedback] = useState<{ text: string; correct: boolean } | null>(null);
  const [isTyping, setIsTyping] = useState(true);
  const [displayedText, setDisplayedText] = useState('');
  
  const npc = activeNPCId ? getNPCById(activeNPCId) : null;
  const dialogue = npc?.dialogues.find(d => d.id === currentDialogueId);
  
  // 打字机效果
  useEffect(() => {
    if (!dialogue) return;
    
    setIsTyping(true);
    setDisplayedText('');
    setSelectedOption(null);
    setShowFeedback(null);
    
    const text = dialogue.text;
    let index = 0;
    
    const timer = setInterval(() => {
      if (index < text.length) {
        setDisplayedText(text.slice(0, index + 1));
        index++;
      } else {
        setIsTyping(false);
        clearInterval(timer);
      }
    }, 30);
    
    return () => clearInterval(timer);
  }, [currentDialogueId, dialogue]);
  
  // 播放对话语音
  const playDialogue = () => {
    if (dialogue) {
      tts.speakSentence(dialogue.text);
    }
  };
  
  // 处理选项点击
  const handleOptionClick = (option: DialogueOption) => {
    if (selectedOption || isTyping) return;
    
    setSelectedOption(option.id);
    
    if (option.isCorrect) {
      setShowFeedback({ text: option.feedback || 'Correct! 🎉', correct: true });
      addScore(10);
      
      // 学习相关单词
      npc?.relatedWords.forEach(wordId => addLearnedWord(wordId));
      
      setTimeout(() => {
        if (option.nextDialogueId) {
          setCurrentDialogue(option.nextDialogueId);
        } else {
          handleClose();
        }
      }, 1500);
    } else {
      setShowFeedback({ text: option.feedback || 'Try again!', correct: false });
      
      setTimeout(() => {
        setSelectedOption(null);
        setShowFeedback(null);
      }, 1500);
    }
  };
  
  // 继续对话
  const handleContinue = () => {
    if (isTyping) {
      // 跳过打字效果
      setDisplayedText(dialogue?.text || '');
      setIsTyping(false);
      return;
    }
    
    if (dialogue?.nextDialogueId && !dialogue.options) {
      setCurrentDialogue(dialogue.nextDialogueId);
    } else if (dialogue?.type === 'farewell') {
      handleClose();
    }
  };
  
  // 关闭对话
  const handleClose = () => {
    if (npc) {
      completeNPC(npc.id);
      showNotification(`完成了与 ${npc.nameCn} 的对话！`);
    }
    setMode('explore');
    setActiveNPC(null);
    setCurrentDialogue(null);
  };
  
  if (!npc || !dialogue) return null;
  
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="absolute inset-0 flex items-end justify-center p-4 pointer-events-none"
    >
      <motion.div
        initial={{ y: 100, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: 100, opacity: 0 }}
        className="game-panel p-6 max-w-2xl w-full pointer-events-auto"
      >
        {/* NPC头像和名字 */}
        <div className="flex items-center gap-4 mb-4">
          <div className="w-16 h-16 rounded-full bg-gradient-to-br from-blue-400 to-blue-600 flex items-center justify-center text-3xl">
            {npc.modelType === 'police' && '👮'}
            {npc.modelType === 'clown' && '🤡'}
            {npc.modelType === 'tourist' && '👩‍💼'}
            {npc.modelType === 'businessman' && '🧑‍💼'}
            {npc.modelType === 'student' && '🎒'}
          </div>
          <div>
            <h3 className="game-title text-xl">{npc.name}</h3>
            <p className="text-gray-500 text-sm">{npc.nameCn}</p>
          </div>
          
          {/* 语音按钮 */}
          <button
            onClick={playDialogue}
            className="ml-auto p-2 rounded-full bg-blue-100 hover:bg-blue-200 transition-colors"
            title="播放语音"
          >
            🔊
          </button>
        </div>
        
        {/* 对话内容 */}
        <div className="dialogue-bubble mb-4">
          <p className="text-lg text-gray-800 min-h-[60px]">
            {displayedText}
            {isTyping && <span className="animate-pulse">|</span>}
          </p>
          {dialogue.translation && !isTyping && (
            <p className="text-sm text-gray-500 mt-2 border-t pt-2">
              {dialogue.translation}
            </p>
          )}
        </div>
        
        {/* 反馈信息 */}
        <AnimatePresence>
          {showFeedback && (
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className={`mb-4 p-3 rounded-xl text-center font-bold ${
                showFeedback.correct 
                  ? 'bg-green-100 text-green-700' 
                  : 'bg-red-100 text-red-700'
              }`}
            >
              {showFeedback.text}
            </motion.div>
          )}
        </AnimatePresence>
        
        {/* 选项 */}
        {dialogue.options && !isTyping && (
          <div className="grid grid-cols-2 gap-3 mb-4">
            {dialogue.options.map((option) => (
              <motion.button
                key={option.id}
                whileHover={{ scale: selectedOption ? 1 : 1.02 }}
                whileTap={{ scale: selectedOption ? 1 : 0.98 }}
                onClick={() => handleOptionClick(option)}
                disabled={!!selectedOption}
                className={`option-button ${
                  selectedOption === option.id
                    ? option.isCorrect ? 'correct' : 'incorrect'
                    : ''
                } ${selectedOption && selectedOption !== option.id ? 'opacity-50' : ''}`}
              >
                {option.text}
              </motion.button>
            ))}
          </div>
        )}
        
        {/* 继续/关闭按钮 */}
        {!dialogue.options && (
          <div className="flex justify-end gap-3">
            <button
              onClick={handleClose}
              className="px-4 py-2 text-gray-600 hover:text-gray-800"
            >
              关闭
            </button>
            <button
              onClick={handleContinue}
              className="game-button"
            >
              {dialogue.type === 'farewell' ? '完成 ✓' : '继续 →'}
            </button>
          </div>
        )}
      </motion.div>
    </motion.div>
  );
}
