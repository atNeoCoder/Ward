'use client';

import { BatteryFull, Power, Wifi, WifiOff } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

interface StatusBarProps {
  onReset: () => void;
  showReset: boolean;
  isOnline: boolean;
}

export function StatusBar({ onReset, showReset, isOnline }: StatusBarProps) {
  return (
    <header className="flex items-center justify-between p-2 md:p-3 w-full h-16 flex-shrink-0 text-muted-foreground hud-border border-t-0 border-x-0">
      <div className="flex items-center gap-4">
        <h1 className="font-headline text-2xl text-glow-primary text-primary">
          WARD
        </h1>
        <div className="font-mono text-sm md:text-base flex flex-col">
           <span className={cn(
            isOnline ? "text-primary/80" : "text-destructive/80"
          )}>
            CONN: {isOnline ? 'ONLINE' : 'OFFLINE'}
          </span>
          <span className="text-muted-foreground">
            AI: {isOnline ? 'GEMINI 1.5 FLASH' : 'GEMMA 3N 4B'}
          </span>
        </div>
      </div>
      <div className="flex items-center gap-4">
        <div className="flex items-center gap-3 text-primary">
          <BatteryFull className="h-6 w-6 text-glow-primary" />
          <span className="font-mono text-lg hidden md:inline">100%</span>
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
          <Power className="h-6 w-6" />
        </Button>
      </div>
    </header>
  );
}
