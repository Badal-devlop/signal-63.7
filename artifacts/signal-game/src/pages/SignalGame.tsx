import React, { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { SignalSymbol, SIGNAL_SYMBOLS, SignalSymbolType } from '@/components/game/SignalSymbols';
import { SignalTile } from '@/components/game/SignalTile';
import { StaticBar } from '@/components/game/StaticBar';
import { LayerProgress } from '@/components/game/LayerProgress';
import { CountdownTimer } from '@/components/game/CountdownTimer';
import { Button } from '@/components/ui/button';

type GameState = 'BRIEFING' | 'PLAYING' | 'SUCCESS' | 'FAILED';

interface DifficultyConfig {
  jamLevel: number;
  layers: number;
  totalTime: number; // seconds
  symbolsPerLayer: number;
}

const DIFFICULTIES: Record<number, DifficultyConfig> = {
  1: { jamLevel: 1, layers: 3, totalTime: 180, symbolsPerLayer: 4 },
  2: { jamLevel: 2, layers: 5, totalTime: 180, symbolsPerLayer: 6 },
  3: { jamLevel: 3, layers: 8, totalTime: 90, symbolsPerLayer: 8 },
};

export default function SignalGame() {
  const [gameState, setGameState] = useState<GameState>('BRIEFING');
  const [difficulty, setDifficulty] = useState<number>(1);
  const [timeLeft, setTimeLeft] = useState<number>(0);
  
  // Game mechanics state
  const [currentLayer, setCurrentLayer] = useState<number>(0);
  const [targetSequence, setTargetSequence] = useState<SignalSymbolType[]>([]);
  const [gridSymbols, setGridSymbols] = useState<SignalSymbolType[]>([]);
  const [playerSequenceIndex, setPlayerSequenceIndex] = useState<number>(0);
  const [staticLevel, setStaticLevel] = useState<number>(0);
  const [tileStates, setTileStates] = useState<Record<number, 'idle' | 'success' | 'error'>>({});

  const MAX_STATIC = 5;
  const config = DIFFICULTIES[difficulty];

  // Timer effect
  useEffect(() => {
    if (gameState === 'PLAYING' && timeLeft > 0) {
      const timer = setInterval(() => {
        setTimeLeft(prev => {
          if (prev <= 1) {
            setGameState('FAILED');
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
      return () => clearInterval(timer);
    }
  }, [gameState, timeLeft]);

  const generateLayer = useCallback((layerIndex: number, currentDiff: number) => {
    const dConf = DIFFICULTIES[currentDiff];
    
    // Pick random symbols for target sequence
    const sequence: SignalSymbolType[] = [];
    for (let i = 0; i < dConf.symbolsPerLayer; i++) {
      sequence.push(SIGNAL_SYMBOLS[Math.floor(Math.random() * SIGNAL_SYMBOLS.length)]);
    }
    
    // Grid needs to have all symbols in target sequence + randoms to make 6 or more
    const grid: SignalSymbolType[] = [...new Set(sequence)];
    while (grid.length < 6) {
      const rSym = SIGNAL_SYMBOLS[Math.floor(Math.random() * SIGNAL_SYMBOLS.length)];
      if (!grid.includes(rSym)) grid.push(rSym);
    }
    // Shuffle grid
    grid.sort(() => Math.random() - 0.5);

    setTargetSequence(sequence);
    setGridSymbols(grid.slice(0, 6)); // Ensure we have exactly 6 grid tiles
    setPlayerSequenceIndex(0);
    setTileStates({});
  }, []);

  const startGame = () => {
    setGameState('PLAYING');
    setTimeLeft(DIFFICULTIES[difficulty].totalTime);
    setCurrentLayer(0);
    setStaticLevel(0);
    generateLayer(0, difficulty);
  };

  const resetLayer = () => {
    setStaticLevel(0);
    generateLayer(currentLayer, difficulty);
  };

  const handleTileClick = (symbol: SignalSymbolType, index: number) => {
    if (gameState !== 'PLAYING') return;

    const expectedSymbol = targetSequence[playerSequenceIndex];
    
    if (symbol === expectedSymbol) {
      // Correct click
      setTileStates(prev => ({ ...prev, [index]: 'success' }));
      
      setTimeout(() => {
        setTileStates(prev => ({ ...prev, [index]: 'idle' }));
        
        if (playerSequenceIndex + 1 >= targetSequence.length) {
          // Layer complete
          if (currentLayer + 1 >= config.layers) {
            setGameState('SUCCESS');
          } else {
            setCurrentLayer(prev => prev + 1);
            generateLayer(currentLayer + 1, difficulty);
          }
        } else {
          setPlayerSequenceIndex(prev => prev + 1);
        }
      }, 300);

    } else {
      // Wrong click
      setTileStates(prev => ({ ...prev, [index]: 'error' }));
      
      const newStatic = staticLevel + 1;
      setStaticLevel(newStatic);
      
      setTimeout(() => {
        setTileStates(prev => ({ ...prev, [index]: 'idle' }));
        if (newStatic >= MAX_STATIC) {
          // Reset layer penalty
          resetLayer();
        }
      }, 400);
    }
  };

  return (
    <div className="min-h-screen w-full relative overflow-hidden bg-background text-primary selection:bg-primary selection:text-background flex flex-col">
      <div className="crt-overlay" />
      <div className="noise-overlay" />

      <main className="relative z-10 flex-1 flex flex-col items-center justify-center p-6 max-w-4xl mx-auto w-full">
        
        <AnimatePresence mode="wait">
          {gameState === 'BRIEFING' && (
            <motion.div 
              key="briefing"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="text-center space-y-8 w-full border border-primary/30 bg-background/80 backdrop-blur p-8 shadow-2xl"
            >
              <div className="space-y-2">
                <h1 className="text-4xl md:text-6xl font-bold tracking-widest uppercase mb-4 shadow-primary drop-shadow-[0_0_10px_rgba(0,255,136,0.8)]">SIGNAL INTERCEPT</h1>
                <p className="text-xl opacity-80 uppercase tracking-widest">Target Frequency: FM 67.3</p>
                <div className="text-sm opacity-60 mt-4 border-l-2 border-primary/50 pl-4 text-left inline-block">
                  <p>Intrusion detected.</p>
                  <p>Frequency locked.</p>
                  <p>Decode sequence initialized.</p>
                </div>
              </div>

              <div className="space-y-4 pt-8">
                <p className="uppercase text-sm tracking-widest opacity-80">Select Threat Level</p>
                <div className="flex gap-4 justify-center">
                  {[1, 2, 3].map(level => (
                    <button
                      key={level}
                      onClick={() => setDifficulty(level)}
                      className={`px-6 py-3 border-2 transition-all font-bold tracking-widest ${
                        difficulty === level 
                        ? 'bg-primary text-background border-primary shadow-[0_0_15px_var(--color-primary)]' 
                        : 'border-primary/50 text-primary hover:bg-primary/10'
                      }`}
                    >
                      JAMMER {level}
                    </button>
                  ))}
                </div>
              </div>

              <div className="pt-8">
                <button 
                  onClick={startGame}
                  className="px-12 py-4 border-2 border-primary text-xl uppercase font-bold tracking-widest hover:bg-primary hover:text-background transition-all shadow-[0_0_10px_var(--color-primary)] animate-pulse"
                >
                  BEGIN INTERCEPT
                </button>
              </div>
            </motion.div>
          )}

          {gameState === 'PLAYING' && (
            <motion.div 
              key="playing"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="w-full h-full flex flex-col gap-8 max-w-3xl"
            >
              {/* Header Info */}
              <div className="flex justify-between items-center border-b border-primary/30 pb-4">
                <div className="space-y-1">
                  <p className="text-xs uppercase tracking-widest opacity-70">Target: FM 67.3</p>
                  <p className="text-xs uppercase tracking-widest opacity-70">Jammer Lvl: {difficulty}</p>
                </div>
                <CountdownTimer timeLeft={timeLeft} totalTime={config.totalTime} />
                <LayerProgress currentLayer={currentLayer} totalLayers={config.layers} />
              </div>

              {/* Target Sequence */}
              <div className="space-y-4">
                <p className="text-sm uppercase tracking-widest text-center opacity-80">Target Sequence</p>
                <div className="flex gap-2 justify-center flex-wrap">
                  {targetSequence.map((sym, idx) => {
                    const isPassed = idx < playerSequenceIndex;
                    const isCurrent = idx === playerSequenceIndex;
                    
                    return (
                      <div 
                        key={idx} 
                        className={`w-12 h-12 border flex items-center justify-center p-2 transition-all duration-300 ${
                          isPassed ? 'border-primary/20 text-primary/20 bg-transparent' :
                          isCurrent ? 'border-primary text-background bg-primary shadow-[0_0_10px_var(--color-primary)]' :
                          'border-primary/50 text-primary bg-background'
                        }`}
                      >
                        <SignalSymbol type={sym} />
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Grid */}
              <motion.div 
                className="grid grid-cols-3 gap-6 place-items-center flex-1 my-8"
                animate={staticLevel >= MAX_STATIC ? { x: [-10, 10, -10, 10, 0] } : {}}
                transition={{ duration: 0.4 }}
              >
                {gridSymbols.map((sym, idx) => (
                  <SignalTile 
                    key={idx}
                    symbol={sym}
                    state={tileStates[idx] || 'idle'}
                    onClick={() => handleTileClick(sym, idx)}
                  />
                ))}
              </motion.div>

              {/* Static Bar */}
              <div className="mt-auto border-t border-primary/30 pt-4">
                <StaticBar level={staticLevel} maxLevel={MAX_STATIC} />
              </div>
            </motion.div>
          )}

          {gameState === 'SUCCESS' && (
            <motion.div 
              key="success"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              className="text-center space-y-8 p-12 border-2 border-primary bg-primary/5"
            >
              <h2 className="text-5xl font-bold tracking-widest text-primary drop-shadow-[0_0_15px_var(--color-primary)] mb-8">DECODE SUCCESS</h2>
              <div className="space-y-4 text-xl tracking-widest">
                <p>FREQUENCY CRACKED.</p>
                <p className="text-white">COMBAT UNLOCKED.</p>
                <div className="mt-8 border-t border-primary/30 pt-4 opacity-80 text-sm flex justify-between px-8">
                  <span>LAYERS CLEARED: {config.layers}</span>
                  <span>TIME REMAINING: {timeLeft}s</span>
                </div>
              </div>
              <div className="pt-12 flex gap-4 justify-center">
                <button onClick={startGame} className="px-8 py-3 border border-primary hover:bg-primary hover:text-background uppercase tracking-widest font-bold transition-colors">
                  REPLAY
                </button>
                <button onClick={() => setGameState('BRIEFING')} className="px-8 py-3 bg-primary text-background hover:bg-primary/80 uppercase tracking-widest font-bold transition-colors shadow-[0_0_10px_var(--color-primary)]">
                  NEW TARGET
                </button>
              </div>
            </motion.div>
          )}

          {gameState === 'FAILED' && (
            <motion.div 
              key="failed"
              initial={{ opacity: 0, filter: 'blur(10px)' }}
              animate={{ opacity: 1, filter: 'blur(0px)' }}
              className="text-center space-y-8 p-12 border-2 border-red-500 bg-red-500/10 text-red-500"
            >
              <h2 className="text-5xl font-bold tracking-widest drop-shadow-[0_0_15px_rgba(239,68,68,0.8)] mb-8">SIGNAL LOST</h2>
              <div className="space-y-4 text-xl tracking-widest uppercase">
                <p>TARGET WENT DARK.</p>
                <p className="opacity-60 text-sm">Encryption rotation detected. Contact lost.</p>
              </div>
              <div className="pt-12">
                <button onClick={startGame} className="px-8 py-3 border border-red-500 text-red-500 hover:bg-red-500 hover:text-white uppercase tracking-widest font-bold transition-colors shadow-[0_0_10px_rgba(239,68,68,0.5)]">
                  RETRY
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

      </main>
    </div>
  );
}
