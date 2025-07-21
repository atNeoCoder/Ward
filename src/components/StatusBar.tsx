'use client';

import { BatteryFull, Power, Wifi } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

interface StatusBarProps {
  onReset: () => void;
  showReset: boolean;
}

export function StatusBar({ onReset, showReset }: StatusBarProps) {
  return (
    <header className="flex items-center justify-between p-2 md:p-4 w-full h-16 flex-shrink-0 text-muted-foreground hud-border border-t-0 border-x-0">
      <div className="flex items-center gap-2">
        <h1 className="font-headline text-xl text-glow-primary text-primary">
          WARD
        </h1>
        <span className="font-mono text-xs text-destructive/80 text-glow-destructive/50">
          [SAFE MODE]
        </span>
      </div>
      <div className="flex items-center gap-4">
        <div className="flex items-center gap-2 text-primary">
          <Wifi className="h-4 w-4 text-glow-primary" />
          <BatteryFull className="h-4 w-4 text-glow-primary" />
          <span className="font-mono text-sm hidden md:inline">100%</span>
        </div>
        <Button
          variant="ghost"
          size="icon"
          onClick={onReset}
          className={cn(
            'text-primary hover:text-primary hover:bg-primary/10 transition-opacity',
            showReset ? 'opacity-100' : 'opacity-0 pointer-events-none'
          )}
          aria-label="Reset View"
        >
          <Power className="h-5 w-5" />
        </Button>
      </div>
    </header>
  );
}
