import React from 'react';
import { motion } from 'framer-motion';

interface StaticBarProps {
  level: number; // 0 to 5 (assuming 5 is max)
  maxLevel: number;
}

export function StaticBar({ level, maxLevel }: StaticBarProps) {
  const percentage = Math.min(100, Math.max(0, (level / maxLevel) * 100));
  
  return (
    <div className="w-full space-y-2">
      <div className="flex justify-between text-xs uppercase tracking-widest font-bold">
        <span>Static Interference</span>
        <span className={percentage >= 80 ? 'text-red-500 animate-pulse' : ''}>
          {Math.round(percentage)}%
        </span>
      </div>
      <div className="h-4 bg-background border border-primary/30 relative overflow-hidden">
        <motion.div 
          className={`absolute top-0 left-0 h-full ${percentage >= 80 ? 'bg-red-500' : 'bg-primary'}`}
          initial={{ width: 0 }}
          animate={{ width: `${percentage}%` }}
          transition={{ duration: 0.3 }}
        />
        {/* Decorative scanline inside bar */}
        <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI0IiBoZWlnaHQ9IjQiPjxyZWN0IHdpZHRoPSI0IiBoZWlnaHQ9IjIiIGZpbGw9ImJsYWNrIiBmaWxsLW9wYWNpdHk9IjAuNSIvPjwvc3ZnPg==')] opacity-50 mix-blend-overlay"></div>
      </div>
    </div>
  );
}
