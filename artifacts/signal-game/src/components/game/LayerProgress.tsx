import React from 'react';

interface LayerProgressProps {
  currentLayer: number;
  totalLayers: number;
}

export function LayerProgress({ currentLayer, totalLayers }: LayerProgressProps) {
  return (
    <div className="flex flex-col items-center space-y-2">
      <div className="text-sm uppercase tracking-widest opacity-80">
        Layer {Math.min(currentLayer, totalLayers)} / {totalLayers}
      </div>
      <div className="flex gap-2">
        {Array.from({ length: totalLayers }).map((_, i) => (
          <div 
            key={i} 
            className={`h-2 w-8 border border-primary/50 transition-colors duration-300 ${
              i < currentLayer ? 'bg-primary shadow-[0_0_8px_var(--color-primary)]' : 'bg-transparent'
            }`}
          />
        ))}
      </div>
    </div>
  );
}
