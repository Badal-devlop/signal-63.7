import React from 'react';
import { motion } from 'framer-motion';

interface CountdownTimerProps {
  timeLeft: number;
  totalTime: number;
}

export function CountdownTimer({ timeLeft, totalTime }: CountdownTimerProps) {
  const percentage = timeLeft / totalTime;
  const isDanger = percentage < 0.2;

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    const ms = Math.floor((seconds % 1) * 100);
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <motion.div 
      className={`font-mono text-4xl tracking-tighter ${isDanger ? 'text-red-500' : 'text-primary'}`}
      animate={isDanger ? { opacity: [1, 0.5, 1] } : {}}
      transition={isDanger ? { repeat: Infinity, duration: 0.5 } : {}}
    >
      {formatTime(timeLeft)}
    </motion.div>
  );
}
