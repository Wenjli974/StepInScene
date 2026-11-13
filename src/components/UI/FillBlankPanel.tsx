import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useGameStore } from '@/stores/gameStore';
import { getNPCById } from '@/data/npcConfig';
import { fillBlankQuestions, getRandomFillBlank } from '@/data/questions';
import { checkFillBlank } from '@/utils/stringMatch';
import { tts } from '@/utils/textToSpeech';
import { FillBlankQuestion } from '@/types';

export function FillBlankPanel() {
  const {
    activeNPCId,
    setMode,
    setActiveNPC,
    setCurrentDialogue,
    addScore,
    addLearnedWord,
    completeNPC,
    showNotification,
  } = useGameStore();
  
  const [currentQuestion, setCurrentQuestion] = useState<FillBlankQuestion | null>(null);
  const [completedQuestions, setCompletedQuestions] = useState<string[]>([]);
  const [userInput, setUserInput] = useState('');
  const [feedback, setFeedback] = useState<{ text: string; correct: boolean } | null>(null);
  const [showHint, setShowHint] = useState(false);
  const [questionCount, setQuestionCount] = useState(0);
  
  const inputRef = useRef<HTMLInputElement>(null);
  const npc = activeNPCId ? getNPCById(activeNPCId) : null;
  
  const maxQuestions = 3;
  
  // 初始化第一个问题
  useEffect(() => {
    loadNextQuestion();
  }, []);
  
  // 自动聚焦输入框
  useEffect(() => {
    if (inputRef.current) {
      inputRef.current.focus();
    }
  }, [currentQuestion]);
  
  const loadNextQuestion = () => {
    const question = getRandomFillBlank(completedQuestions);
    if (question) {
      setCurrentQuestion(question);
      setUserInput('');
      setFeedback(null);
      setShowHint(false);
    }
  };
  
  const handleSubmit = () => {
    if (!currentQuestion || !userInput.trim()) return;
    
    const result = checkFillBlank(userInput.trim(), currentQuestion.answer);
    
    if (result.isCorrect) {
      setFeedback({ text: result.feedback, correct: true });
      addScore(15);
      addLearnedWord(currentQuestion.wordId);
      
      // 播放正确答案发音
      tts.speakWord(currentQuestion.answer);
      
      setCompletedQuestions([...completedQuestions, currentQuestion.id]);
      setQuestionCount(questionCount + 1);
      
      setTimeout(() => {
        if (questionCount + 1 >= maxQuestions) {
          handleComplete();
        } else {
          loadNextQuestion();
        }
      }, 1500);
    } else {
      setFeedback({ text: result.feedback, correct: false });
      
      setTimeout(() => {
        setFeedback(null);
      }, 1500);
    }
  };
  
  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleSubmit();
    }
  };
  
  const handleSkip = () => {
    setCompletedQuestions([...completedQuestions, currentQuestion?.id || '']);
    setQuestionCount(questionCount + 1);
    
    if (questionCount + 1 >= maxQuestions) {
      handleComplete();
    } else {
      loadNextQuestion();
    }
  };
  
  const handleComplete = () => {
    if (npc) {
      completeNPC(npc.id);
      showNotification(`完成了与 ${npc.nameCn} 的填空练习！`);
    }
    handleClose();
  };
  
  const handleClose = () => {
    setMode('explore');
    setActiveNPC(null);
    setCurrentDialogue(null);
  };
  
  // 渲染填空句子
  const renderSentence = () => {
    if (!currentQuestion) return null;
    
    const parts = currentQuestion.sentence.split('[____]');
    
    return (
      <p className="text-xl text-gray-800">
        {parts[0]}
        <span className="inline-block min-w-[80px] mx-1 px-3 py-1 border-b-4 border-game-primary bg-blue-50 rounded">
          {userInput || '______'}
        </span>
        {parts[1]}
      </p>
    );
  };
  
  if (!npc || !currentQuestion) return null;
  
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="absolute inset-0 flex items-center justify-center p-4 bg-black/20 pointer-events-auto"
    >
      <motion.div
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.9, opacity: 0 }}
        className="game-panel p-6 max-w-xl w-full"
      >
        {/* 头部 */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <span className="text-3xl">📝</span>
            <div>
              <h3 className="game-title text-xl">填空练习</h3>
              <p className="text-gray-500 text-sm">Fill in the blank</p>
            </div>
          </div>
          
          {/* 进度 */}
          <div className="text-right">
            <div className="text-sm text-gray-500">进度</div>
            <div className="font-bold text-game-primary">
              {questionCount + 1} / {maxQuestions}
            </div>
          </div>
        </div>
        
        {/* NPC对话 */}
        <div className="bg-blue-50 rounded-xl p-4 mb-6">
          <div className="flex items-center gap-2 mb-2">
            <span className="text-2xl">
              {npc.modelType === 'tourist' && '👩‍💼'}
            </span>
            <span className="font-bold text-gray-700">{npc.nameCn}:</span>
          </div>
          <p className="text-gray-600">请把正确的单词填入空白处！</p>
        </div>
        
        {/* 句子 */}
        <div className="bg-white rounded-xl p-6 mb-4 border-2 border-gray-100">
          {renderSentence()}
        </div>
        
        {/* 提示 */}
        <AnimatePresence>
          {showHint && currentQuestion.hint && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="bg-yellow-50 border-2 border-yellow-200 rounded-xl p-3 mb-4"
            >
              <span className="text-yellow-700">💡 提示: {currentQuestion.hint}</span>
            </motion.div>
          )}
        </AnimatePresence>
        
        {/* 反馈 */}
        <AnimatePresence>
          {feedback && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className={`p-4 rounded-xl mb-4 text-center font-bold ${
                feedback.correct
                  ? 'bg-green-100 text-green-700'
                  : 'bg-red-100 text-red-700'
              }`}
            >
              {feedback.text}
              {feedback.correct && (
                <div className="text-sm font-normal mt-1">
                  正确答案: <span className="font-bold">{currentQuestion.answer}</span>
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
        
        {/* 输入框 */}
        <div className="flex gap-3 mb-4">
          <input
            ref={inputRef}
            type="text"
            value={userInput}
            onChange={(e) => setUserInput(e.target.value)}
            onKeyPress={handleKeyPress}
            placeholder="输入你的答案..."
            className="game-input flex-1"
            disabled={!!feedback?.correct}
          />
          <button
            onClick={handleSubmit}
            disabled={!userInput.trim() || !!feedback?.correct}
            className="game-button-success px-6 disabled:opacity-50"
          >
            确认 ✓
          </button>
        </div>
        
        {/* 操作按钮 */}
        <div className="flex justify-between">
          <div className="flex gap-2">
            <button
              onClick={() => setShowHint(!showHint)}
              className="px-4 py-2 text-yellow-600 hover:bg-yellow-50 rounded-lg"
            >
              💡 {showHint ? '隐藏提示' : '显示提示'}
            </button>
            <button
              onClick={() => tts.speakSentence(currentQuestion.sentence.replace('[____]', currentQuestion.answer))}
              className="px-4 py-2 text-blue-600 hover:bg-blue-50 rounded-lg"
            >
              🔊 听发音
            </button>
          </div>
          
          <div className="flex gap-2">
            <button
              onClick={handleSkip}
              className="px-4 py-2 text-gray-500 hover:text-gray-700"
            >
              跳过 →
            </button>
            <button
              onClick={handleClose}
              className="px-4 py-2 text-red-500 hover:text-red-700"
            >
              退出
            </button>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}
