import { motion, AnimatePresence } from 'framer-motion';
import { useGameStore } from '@/stores/gameStore';

export function Notification() {
  const notification = useGameStore((state) => state.notification);
  
  return (
    <AnimatePresence>
      {notification && (
        <motion.div
          initial={{ opacity: 0, y: -50, x: '-50%' }}
          animate={{ opacity: 1, y: 0, x: '-50%' }}
          exit={{ opacity: 0, y: -50, x: '-50%' }}
          className="fixed top-20 left-1/2 z-50 pointer-events-none"
        >
          <div className="game-panel px-6 py-3 flex items-center gap-3">
            <span className="text-2xl">🎉</span>
            <span className="font-bold text-gray-700">{notification}</span>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
