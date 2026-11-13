import { motion, AnimatePresence } from 'framer-motion';
import { useGameStore } from '@/stores/gameStore';

export function ScorePopup() {
  const scorePopup = useGameStore((state) => state.scorePopup);
  
  return (
    <AnimatePresence>
      {scorePopup && (
        <motion.div
          key={scorePopup.id}
          initial={{ opacity: 1, y: 0, scale: 1 }}
          animate={{ opacity: 0, y: -60, scale: 1.5 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 1, ease: 'easeOut' }}
          className="fixed top-1/3 left-1/2 transform -translate-x-1/2 z-50 pointer-events-none"
        >
          <span className="text-4xl font-bold text-yellow-500 drop-shadow-lg" style={{ fontFamily: "'Fredoka One', cursive" }}>
            +{scorePopup.score} ⭐
          </span>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
