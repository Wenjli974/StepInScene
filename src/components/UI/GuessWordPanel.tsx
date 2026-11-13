import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useGameStore } from '@/stores/gameStore';
import { getNPCById } from '@/data/npcConfig';
import { guessWordQuestions, getRandomGuessWord } from '@/data/questions';
import { checkAnswer } from '@/utils/stringMatch';
import { tts } from '@/utils/textToSpeech';
import { GuessWordQuestion } from '@/types';

export function GuessWordPanel() {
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
  
  const [currentQuestion, setCurrentQuestion] = useState<GuessWordQuestion | null>(null);
  const [completedQuestions, setCompletedQuestions] = useState<string[]>([]);
  const [userInput, setUserInput] = useState('');
  const [feedback, setFeedback] = useState<{ text: string; correct: boolean } | null>(null);
  const [attempts, setAttempts] = useState(0);
  const [showTranslation, setShowTranslation] = useState(false);
  const [questionCount, setQuestionCount] = useState(0);
  
  const inputRef = useRef<HTMLInputElement>(null);
  const npc = activeNPCId ? getNPCById(activeNPCId) : null;
  
  const maxQuestions = 3;
  const maxAttempts = 3;
  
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
    const question = getRandomGuessWord(completedQuestions);
    if (question) {
      setCurrentQuestion(question);
      setUserInput('');
      setFeedback(null);
      setAttempts(0);
      setShowTranslation(false);
    }
  };
  
  const handleSubmit = () => {
    if (!currentQuestion || !userInput.trim()) return;
    
    const result = checkAnswer(
      userInput.trim(),
      currentQuestion.answer,
      currentQuestion.acceptableAnswers
    );
    
    if (result.isCorrect) {
      setFeedback({ text: 'Correct! 🎉 Great job!', correct: true });
      addScore(20);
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
      }, 2000);
    } else {
      const newAttempts = attempts + 1;
      setAttempts(newAttempts);
      
      if (newAttempts >= maxAttempts) {
        setFeedback({ 
          text: `The answer is: ${currentQuestion.answer}`, 
          correct: false 
        });
        
        setTimeout(() => {
          setCompletedQuestions([...completedQuestions, currentQuestion.id]);
          setQuestionCount(questionCount + 1);
          
          if (questionCount + 1 >= maxQuestions) {
            handleComplete();
          } else {
            loadNextQuestion();
          }
        }, 2000);
      } else {
        const hints = [
          'Not quite! Try again.',
          'Almost there! One more try!',
          'Keep thinking...',
        ];
        setFeedback({ text: hints[newAttempts - 1] || 'Try again!', correct: false });
        
        setTimeout(() => {
          setFeedback(null);
          setUserInput('');
        }, 1500);
      }
    }
  };
  
  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleSubmit();
    }
  };
  
  const handleComplete = () => {
    if (npc) {
      completeNPC(npc.id);
      showNotification(`完成了与 ${npc.nameCn} 的猜词游戏！`);
    }
    handleClose();
  };
  
  const handleClose = () => {
    setMode('explore');
    setActiveNPC(null);
    setCurrentDialogue(null);
  };
  
  const playDescription = () => {
    if (currentQuestion) {
      tts.speakSentence(currentQuestion.description);
    }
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
            <span className="text-3xl">🎯</span>
            <div>
              <h3 className="game-title text-xl">猜词游戏</h3>
              <p className="text-gray-500 text-sm">Guess the Word</p>
            </div>
          </div>
          
          {/* 进度和尝试次数 */}
          <div className="text-right">
            <div className="text-sm text-gray-500">第 {questionCount + 1}/{maxQuestions} 题</div>
            <div className="text-sm text-orange-500">剩余尝试: {maxAttempts - attempts}</div>
          </div>
        </div>
        
        {/* 小丑对话 */}
        <div className="bg-purple-50 rounded-xl p-4 mb-6">
          <div className="flex items-center gap-2 mb-2">
            <span className="text-3xl">🤡</span>
            <span className="font-bold text-gray-700">{npc.nameCn}:</span>
          </div>
          <p className="text-gray-600">听我描述，猜猜这是什么单词！</p>
        </div>
        
        {/* 描述卡片 */}
        <motion.div
          initial={{ rotateY: 90 }}
          animate={{ rotateY: 0 }}
          className="bg-gradient-to-br from-yellow-100 to-orange-100 rounded-2xl p-6 mb-6 border-4 border-yellow-300"
        >
          <div className="flex justify-between items-start mb-3">
            <span className="text-2xl">❓</span>
            <button
              onClick={playDescription}
              className="p-2 bg-white rounded-full hover:bg-gray-100 transition-colors"
              title="播放描述"
            >
              🔊
            </button>
          </div>
          
          <p className="text-xl text-gray-800 leading-relaxed mb-3">
            "{currentQuestion.description}"
          </p>
          
          {/* 中文翻译开关 */}
          <button
            onClick={() => setShowTranslation(!showTranslation)}
            className="text-sm text-gray-500 hover:text-gray-700"
          >
            {showTranslation ? '隐藏翻译 ▲' : '显示翻译 ▼'}
          </button>
          
          <AnimatePresence>
            {showTranslation && (
              <motion.p
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="text-gray-600 mt-2 pt-2 border-t border-yellow-300"
              >
                {currentQuestion.descriptionCn}
              </motion.p>
            )}
          </AnimatePresence>
        </motion.div>
        
        {/* 反馈 */}
        <AnimatePresence>
          {feedback && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className={`p-4 rounded-xl mb-4 text-center font-bold text-lg ${
                feedback.correct
                  ? 'bg-green-100 text-green-700'
                  : 'bg-orange-100 text-orange-700'
              }`}
            >
              {feedback.text}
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
            placeholder="Type your answer..."
            className="game-input flex-1 text-center text-xl"
            disabled={!!feedback?.correct || attempts >= maxAttempts}
            autoComplete="off"
          />
        </div>
        
        {/* 提交按钮 */}
        <div className="flex justify-center mb-4">
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={handleSubmit}
            disabled={!userInput.trim() || !!feedback?.correct || attempts >= maxAttempts}
            className="game-button-secondary px-12 py-3 text-xl disabled:opacity-50"
          >
            🎯 猜一猜！
          </motion.button>
        </div>
        
        {/* 底部按钮 */}
        <div className="flex justify-between">
          <div className="flex gap-2">
            <button
              onClick={playDescription}
              className="px-4 py-2 text-blue-600 hover:bg-blue-50 rounded-lg"
            >
              🔊 再听一遍
            </button>
          </div>
          
          <button
            onClick={handleClose}
            className="px-4 py-2 text-red-500 hover:text-red-700"
          >
            退出游戏
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}
