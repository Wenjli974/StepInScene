import { motion } from 'framer-motion';
import { useGameStore } from '@/stores/gameStore';

export function StartScreen() {
  const startGame = useGameStore((state) => state.startGame);

  return (
    <div className="w-full h-full flex items-center justify-center bg-gradient-to-b from-sky-400 via-sky-300 to-green-300 overflow-hidden relative">
      {/* 装饰性云朵 */}
      <motion.div
        className="absolute top-20 left-10 w-32 h-16 bg-white rounded-full opacity-80"
        animate={{ x: [0, 20, 0] }}
        transition={{ duration: 8, repeat: Infinity, ease: "easeInOut" }}
      />
      <motion.div
        className="absolute top-32 right-20 w-40 h-20 bg-white rounded-full opacity-70"
        animate={{ x: [0, -30, 0] }}
        transition={{ duration: 10, repeat: Infinity, ease: "easeInOut" }}
      />
      <motion.div
        className="absolute top-16 left-1/3 w-24 h-12 bg-white rounded-full opacity-60"
        animate={{ x: [0, 15, 0] }}
        transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
      />

      {/* 主要内容 */}
      <motion.div
        initial={{ opacity: 0, y: 50 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8 }}
        className="text-center z-10"
      >
        {/* Logo */}
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ delay: 0.3, type: "spring", stiffness: 200 }}
          className="mb-8"
        >
          <h1 className="text-7xl font-bold text-white drop-shadow-lg" style={{ fontFamily: "'Fredoka One', cursive" }}>
            🌍 EngWorld
          </h1>
          <p className="text-2xl text-white/90 mt-4 font-semibold">
            探索世界，学习英语！
          </p>
        </motion.div>

        {/* 特性介绍 */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.6 }}
          className="mb-8 flex gap-6 justify-center flex-wrap"
        >
          <FeatureCard icon="🚕" title="交通工具" desc="学习8个单词" />
          <FeatureCard icon="👮" title="NPC互动" desc="对话练习" />
          <FeatureCard icon="📝" title="填空游戏" desc="巩固记忆" />
        </motion.div>

        {/* 开始按钮 */}
        <motion.button
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.9 }}
          whileHover={{ scale: 1.1 }}
          whileTap={{ scale: 0.95 }}
          onClick={startGame}
          className="game-button text-2xl px-12 py-5 rounded-2xl shadow-xl"
        >
          🎮 开始游戏
        </motion.button>

        {/* 操作提示 */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1.2 }}
          className="mt-8 text-white/80"
        >
          <p className="text-sm">使用 WASD 或 方向键 移动 | 点击地面移动 | 点击NPC对话</p>
        </motion.div>
      </motion.div>

      {/* 底部装饰 */}
      <div className="absolute bottom-0 left-0 right-0 h-32 bg-gradient-to-t from-green-500 to-transparent" />
      
      {/* 装饰性元素 */}
      <motion.div
        className="absolute bottom-10 left-20 text-6xl"
        animate={{ y: [0, -10, 0] }}
        transition={{ duration: 2, repeat: Infinity }}
      >
        🚂
      </motion.div>
      <motion.div
        className="absolute bottom-16 right-32 text-5xl"
        animate={{ y: [0, -8, 0] }}
        transition={{ duration: 2.5, repeat: Infinity, delay: 0.5 }}
      >
        🚑
      </motion.div>
      <motion.div
        className="absolute bottom-20 left-1/2 text-4xl"
        animate={{ y: [0, -6, 0], rotate: [0, 5, -5, 0] }}
        transition={{ duration: 3, repeat: Infinity }}
      >
        🚲
      </motion.div>
    </div>
  );
}

function FeatureCard({ icon, title, desc }: { icon: string; title: string; desc: string }) {
  return (
    <motion.div
      whileHover={{ scale: 1.05, y: -5 }}
      className="bg-white/20 backdrop-blur-sm rounded-xl p-4 min-w-[120px]"
    >
      <div className="text-4xl mb-2">{icon}</div>
      <div className="text-white font-bold">{title}</div>
      <div className="text-white/80 text-sm">{desc}</div>
    </motion.div>
  );
}
