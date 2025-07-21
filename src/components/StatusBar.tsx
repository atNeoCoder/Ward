'use client';

import { BatteryFull, Power } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

interface StatusBarProps {
  onReset: () => void;
  showReset: boolean;
  isOnline: boolean;
}

export function StatusBar({ onReset, showReset, isOnline }: StatusBarProps) {
  return (
    <header className="flex items-center justify-between p-2 md:px-3 w-full h-14 flex-shrink-0 text-muted-foreground hud-border border-t-0 border-x-0">
      <div className="flex items-center gap-4">
        <h1 className="font-headline text-2xl text-glow-primary text-primary">
          WARD
        </h1>
        <div className={cn(
          "font-mono text-xs md:text-sm",
           isOnline ? "text-primary/80" : "text-destructive/80"
        )}>
           {isOnline ? (
              <>
                <span>INTERNET: ON</span>
                <span className="ml-2 md:ml-4">MOBILE: ON</span>
                <span className="ml-2 md:ml-4">AI: GEMINI</span>
              </>
            ) : (
              <>
                <span>INTERNET: OFF</span>
                <span className="ml-2 md:ml-4">MOBILE: OFF</span>
                <span className="ml-2 md:ml-4">AI: GEMMA</span>
              </>
            )}
        </div>
      </div>
      <div className="flex items-center gap-4">
        <div className="flex items-center gap-2 md:gap-3 text-primary">
          <BatteryFull className="h-5 w-5 md:h-6 md:w-6 text-glow-primary" />
          <span className="font-mono text-sm md:text-lg hidden md:inline">100%</span>
        </div>
        <Button
          variant="ghost"
          size="icon"
          onClick={onReset}
          className={cn(
            'text-primary hover:text-primary hover:bg-primary/10 transition-opacity h-8 w-8',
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
