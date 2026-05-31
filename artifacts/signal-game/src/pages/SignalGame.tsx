import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import GameCanvas from '@/components/game/GameCanvas';
import type { GameStats } from '@/components/game/gameEngine';

type AppState = 'TITLE' | 'PLAYING' | 'GAME_OVER' | 'WIN';

export default function SignalGame() {
  const [appState, setAppState] = useState<AppState>('TITLE');
  const [finalStats, setFinalStats] = useState<GameStats | null>(null);

  const startGame = () => {
    setAppState('PLAYING');
    setFinalStats(null);
  };

  const handleGameOver = (stats: GameStats) => {
    setFinalStats(stats);
    setAppState('GAME_OVER');
  };

  const handleWin = (stats: GameStats) => {
    setFinalStats(stats);
    setAppState('WIN');
  };

  return (
    <div className="min-h-screen w-full relative overflow-hidden bg-background text-primary selection:bg-primary selection:text-background flex flex-col font-mono">
      <div className="crt-overlay" />
      <div className="noise-overlay" />

      {appState === 'PLAYING' && (
        <GameCanvas onGameOver={handleGameOver} onWin={handleWin} />
      )}

      <main className="relative z-50 flex-1 flex flex-col items-center justify-center p-6 max-w-4xl mx-auto w-full pointer-events-none">
        
        <AnimatePresence mode="wait">
          {appState === 'TITLE' && (
            <motion.div 
              key="title"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="text-center space-y-8 w-full border border-primary/30 bg-background/80 backdrop-blur p-12 shadow-2xl pointer-events-auto"
            >
              <div className="space-y-4">
                <h1 className="text-6xl md:text-8xl font-bold tracking-widest uppercase mb-4 shadow-primary drop-shadow-[0_0_15px_rgba(0,255,136,0.8)]">SIGNAL</h1>
                <p className="text-2xl opacity-90 uppercase tracking-widest text-white drop-shadow-[0_0_8px_rgba(255,255,255,0.8)]">FREQUENCY WARFARE</p>
                <div className="text-sm opacity-80 mt-6 border-l-2 border-primary/50 pl-4 text-left inline-block max-w-lg">
                  <p className="mb-2">Corrupted drones have overrun the broadcast towers.</p>
                  <p className="mb-2">Restore signal integrity.</p>
                  <p className="mb-2">Collect all wave tokens.</p>
                  <p>Survive.</p>
                </div>
              </div>

              <div className="space-y-2 pt-6 text-sm opacity-70">
                <p>WASD / ARROWS = Move</p>
                <p>SPACE / W / UP = Jump</p>
                <p>Q = Signal Burst</p>
              </div>

              <div className="pt-8">
                <button 
                  onClick={startGame}
                  className="px-12 py-4 border-2 border-primary text-xl uppercase font-bold tracking-widest hover:bg-primary hover:text-background transition-all shadow-[0_0_15px_var(--color-primary)] animate-pulse"
                >
                  [ PRESS TO DEPLOY ]
                </button>
              </div>
            </motion.div>
          )}

          {appState === 'GAME_OVER' && finalStats && (
            <motion.div 
              key="game_over"
              initial={{ opacity: 0, filter: 'blur(10px)' }}
              animate={{ opacity: 1, filter: 'blur(0px)' }}
              className="text-center space-y-8 p-12 border-2 border-red-500 bg-red-950/80 backdrop-blur text-red-500 pointer-events-auto w-full max-w-2xl"
            >
              <h2 className="text-6xl font-bold tracking-widest drop-shadow-[0_0_15px_rgba(239,68,68,0.8)] mb-8">SIGNAL LOST</h2>
              <div className="space-y-4 text-xl tracking-widest uppercase mb-8">
                <p>Score: {finalStats.score}</p>
                <p>Level Reached: {finalStats.levelReached}</p>
                <p>Tokens Collected: {finalStats.totalTokens}</p>
                <p>Time Survived: {Math.floor(finalStats.timePlayed)}s</p>
              </div>
              <div className="pt-8 flex gap-6 justify-center">
                <button onClick={startGame} className="px-8 py-4 border-2 border-red-500 text-red-500 hover:bg-red-500 hover:text-white uppercase tracking-widest font-bold transition-colors shadow-[0_0_10px_rgba(239,68,68,0.5)]">
                  [ R ] RETRY
                </button>
                <button onClick={() => setAppState('TITLE')} className="px-8 py-4 bg-red-500 text-black hover:bg-red-400 uppercase tracking-widest font-bold transition-colors">
                  [ M ] MAIN MENU
                </button>
              </div>
            </motion.div>
          )}

          {appState === 'WIN' && finalStats && (
            <motion.div 
              key="win"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              className="text-center space-y-8 p-12 border-2 border-primary bg-primary/10 backdrop-blur pointer-events-auto w-full max-w-2xl"
            >
              <h2 className="text-5xl md:text-6xl font-bold tracking-widest text-primary drop-shadow-[0_0_20px_var(--color-primary)] mb-8">BROADCAST RESTORED</h2>
              <p className="text-2xl text-white tracking-widest mb-8">ALL FREQUENCIES SECURED</p>
              
              <div className="space-y-4 text-xl tracking-widest uppercase mb-8 border-t border-primary/30 pt-8">
                <p>Total Score: {finalStats.score}</p>
                <p>Total Tokens: {finalStats.totalTokens}</p>
                <p>Total Time: {Math.floor(finalStats.timePlayed)}s</p>
              </div>
              
              <div className="pt-8 flex gap-6 justify-center">
                <button onClick={startGame} className="px-8 py-4 border-2 border-primary hover:bg-primary hover:text-background uppercase tracking-widest font-bold transition-colors shadow-[0_0_10px_var(--color-primary)]">
                  [ R ] PLAY AGAIN
                </button>
                <button onClick={() => setAppState('TITLE')} className="px-8 py-4 bg-primary text-background hover:bg-primary/80 uppercase tracking-widest font-bold transition-colors">
                  [ M ] MAIN MENU
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>
      
      {/* Keyboard shortcuts for buttons */}
      {(appState === 'GAME_OVER' || appState === 'WIN') && (
        <KeyboardHandler 
          onRetry={startGame} 
          onMenu={() => setAppState('TITLE')} 
        />
      )}
    </div>
  );
}

function KeyboardHandler({ onRetry, onMenu, onStart, state }: { onRetry: () => void, onMenu: () => void, onStart: () => void, state: AppState }) {
  React.useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (state === 'TITLE' && e.key === 'Enter') onStart();
      if ((state === 'GAME_OVER' || state === 'WIN') && e.key.toLowerCase() === 'r') onRetry();
      if ((state === 'GAME_OVER' || state === 'WIN') && e.key.toLowerCase() === 'm') onMenu();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [onRetry, onMenu, onStart, state]);
  return null;
}
