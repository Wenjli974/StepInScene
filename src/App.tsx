import { Suspense } from 'react';
import { Game } from './components/Game/Game';
import { StartScreen } from './components/UI/StartScreen';
import { useGameStore } from './stores/gameStore';

function App() {
  const gameStarted = useGameStore((state) => state.gameStarted);

  return (
    <div className="w-full h-full">
      {!gameStarted ? (
        <StartScreen />
      ) : (
        <Suspense fallback={<LoadingScreen />}>
          <Game />
        </Suspense>
      )}
    </div>
  );
}

function LoadingScreen() {
  return (
    <div className="w-full h-full flex items-center justify-center bg-gradient-to-b from-sky-400 to-sky-200">
      <div className="text-center">
        <div className="loading-spinner mx-auto mb-4"></div>
        <p className="text-xl font-bold text-white">Loading EngWorld...</p>
      </div>
    </div>
  );
}

export default App;
