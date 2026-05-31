import React from 'react';

export const SIGNAL_SYMBOLS = [
  'SQUARE_WAVE',
  'SINE_ARC',
  'SPIKE',
  'FLAT_LINE',
  'DOUBLE_PEAK',
  'PULSE_TRAIN',
  'AM_BURST',
  'FM_ZIGZAG'
] as const;

export type SignalSymbolType = typeof SIGNAL_SYMBOLS[number];

interface SymbolProps extends React.SVGProps<SVGSVGElement> {
  type: SignalSymbolType;
}

export function SignalSymbol({ type, ...props }: SymbolProps) {
  const renderPath = () => {
    switch (type) {
      case 'SQUARE_WAVE':
        return <path d="M 5 50 L 30 50 L 30 20 L 70 20 L 70 80 L 95 80" fill="none" stroke="currentColor" strokeWidth="4" strokeLinejoin="miter" />;
      case 'SINE_ARC':
        return <path d="M 5 50 Q 25 10 50 50 T 95 50" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />;
      case 'SPIKE':
        return <path d="M 5 50 L 45 50 L 50 10 L 55 50 L 95 50" fill="none" stroke="currentColor" strokeWidth="4" strokeLinejoin="miter" />;
      case 'FLAT_LINE':
        return <path d="M 5 50 L 95 50" fill="none" stroke="currentColor" strokeWidth="4" />;
      case 'DOUBLE_PEAK':
        return <path d="M 5 50 L 25 50 L 35 20 L 50 80 L 65 20 L 75 50 L 95 50" fill="none" stroke="currentColor" strokeWidth="4" strokeLinejoin="miter" />;
      case 'PULSE_TRAIN':
        return <path d="M 5 50 L 15 50 L 15 20 L 25 20 L 25 50 L 35 50 L 35 20 L 45 20 L 45 50 L 95 50" fill="none" stroke="currentColor" strokeWidth="4" strokeLinejoin="miter" />;
      case 'AM_BURST':
        return <path d="M 5 50 L 20 50 L 25 30 L 30 70 L 35 20 L 40 80 L 45 10 L 55 90 L 60 20 L 65 70 L 70 30 L 75 50 L 95 50" fill="none" stroke="currentColor" strokeWidth="4" strokeLinejoin="miter" />;
      case 'FM_ZIGZAG':
        return <path d="M 5 50 L 20 20 L 30 80 L 45 20 L 50 80 L 55 20 L 65 80 L 80 20 L 95 50" fill="none" stroke="currentColor" strokeWidth="4" strokeLinejoin="miter" />;
      default:
        return <path d="M 5 50 L 95 50" fill="none" stroke="currentColor" strokeWidth="4" />;
    }
  };

  return (
    <svg viewBox="0 0 100 100" className="w-full h-full" {...props}>
      {renderPath()}
    </svg>
  );
}
