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
    <header className="flex items-center justify-between p-2 md:p-4 w-full h-16 flex-shrink-0 text-muted-foreground hud-border border-t-0 border-x-0">
      <div className="flex items-center gap-4">
        <h1 className="font-headline text-2xl text-glow-primary text-primary">
          WARD
        </h1>
        <span className={cn(
            "font-mono text-sm",
            isOnline ? "text-primary/80 text-glow-primary/50" : "text-destructive/80 text-glow-destructive/50"
          )}>
          [{isOnline ? 'ONLINE' : 'OFFLINE - SAFE MODE'}]
        </span>
      </div>
      <div className="flex items-center gap-6">
        <div className="flex items-center gap-3 text-primary">
          {isOnline ? <Wifi className="h-6 w-6 text-glow-primary" /> : <WifiOff className="h-6 w-6 text-glow-destructive text-destructive" />}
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
