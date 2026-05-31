import React from 'react';
import { motion } from 'framer-motion';
import { SignalSymbol, SignalSymbolType } from './SignalSymbols';

interface SignalTileProps {
  symbol: SignalSymbolType;
  onClick: () => void;
  state: 'idle' | 'success' | 'error';
  disabled?: boolean;
}

export function SignalTile({ symbol, onClick, state, disabled }: SignalTileProps) {
  const getColors = () => {
    if (state === 'success') return 'bg-primary text-background border-primary shadow-[0_0_15px_var(--color-primary)]';
    if (state === 'error') return 'bg-red-500 text-white border-red-500 shadow-[0_0_15px_rgba(239,68,68,1)]';
    return 'bg-background text-primary border-primary/40 hover:bg-primary/10 hover:border-primary';
  };

  return (
    <motion.button
      whileHover={!disabled ? { scale: 1.05 } : {}}
      whileTap={!disabled ? { scale: 0.95 } : {}}
      onClick={onClick}
      disabled={disabled}
      className={`relative w-24 h-24 border-2 transition-all duration-200 flex items-center justify-center p-4 cursor-pointer overflow-hidden ${getColors()}`}
    >
      <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI0IiBoZWlnaHQ9IjQiPjxyZWN0IHdpZHRoPSI0IiBoZWlnaHQ9IjIiIGZpbGw9ImJsYWNrIiBmaWxsLW9wYWNpdHk9IjAuMSIvPjwvc3ZnPg==')] pointer-events-none opacity-50"></div>
      <SignalSymbol type={symbol} />
    </motion.button>
  );
}
