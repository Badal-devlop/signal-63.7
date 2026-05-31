import React, { useEffect, useRef } from 'react';
import { createLevel, updateGame, drawGame, GameState, GameStats } from './gameEngine';

interface GameCanvasProps {
  onGameOver: (stats: GameStats) => void;
  onWin: (stats: GameStats) => void;
}

export default function GameCanvas({ onGameOver, onWin }: GameCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stateRef = useRef<GameState>(createLevel(1));
  const keysRef = useRef<Set<string>>(new Set());
  const requestRef = useRef<number>();
  const lastTimeRef = useRef<number>(0);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      keysRef.current.add(e.key.toLowerCase());
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) {
        e.preventDefault();
      }
    };
    const handleKeyUp = (e: KeyboardEvent) => {
      keysRef.current.delete(e.key.toLowerCase());
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const handleResize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    handleResize();
    window.addEventListener('resize', handleResize);

    const ctx = canvas.getContext('2d')!;

    const loop = (time: number) => {
      if (!lastTimeRef.current) lastTimeRef.current = time;
      // Cap deltaTime to 50ms
      const dt = Math.min((time - lastTimeRef.current) / 1000, 0.05);
      lastTimeRef.current = time;

      const state = stateRef.current;
      
      updateGame(state, dt, keysRef.current);
      drawGame(ctx, state, canvas.width, canvas.height);

      if (state.status === 'game_over') {
        onGameOver(state.stats);
        return;
      }
      
      if (state.status === 'win') {
        onWin(state.stats);
        return;
      }

      requestRef.current = requestAnimationFrame(loop);
    };

    requestRef.current = requestAnimationFrame(loop);

    return () => {
      window.removeEventListener('resize', handleResize);
      if (requestRef.current) cancelAnimationFrame(requestRef.current);
    };
  }, [onGameOver, onWin]);

  return (
    <canvas
      ref={canvasRef}
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        width: '100vw',
        height: '100vh',
        zIndex: 1,
        backgroundColor: '#05140a'
      }}
    />
  );
}
