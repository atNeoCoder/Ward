'use client';

import { BatteryFull } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from './ui/button';

interface StatusBarProps {
  onReset: () => void;
  showReset: boolean;
  isOnline: boolean;
}

export function StatusBar({ onReset, showReset, isOnline }: StatusBarProps) {
  return (
    <header className="flex items-center justify-between p-2 md:px-3 w-full h-14 flex-shrink-0 text-muted-foreground hud-border border-t-0 border-x-0">
      <div className="flex items-center gap-4">
        <Button variant="ghost" className="p-0 h-auto hover:bg-transparent" onClick={onReset}>
            <h1 className="font-headline text-lg text-glow-primary text-primary">
            WARD
            </h1>
        </Button>
        <div className={cn(
          "font-mono text-xs md:text-sm",
           isOnline ? "text-primary/80" : "text-destructive/80"
        )}>
           {isOnline ? (
              <>
                <span>INTERNET: <span className="font-black">ON</span></span>
                <span className="ml-2 md:ml-4">MOBILE: <span className="font-black">ON</span></span>
                <span className="ml-2 md:ml-4">AI: <span className="font-black">GEMINI</span></span>
              </>
            ) : (
              <>
                <span>INTERNET: <span className="font-black">OFF</span></span>
                <span className="ml-2 md:ml-4">MOBILE: <span className="font-black">OFF</span></span>
                <span className="ml-2 md:ml-4">AI: <span className="font-black">GEMMA</span></span>
              </>
            )}
        </div>
      </div>
      <div className="flex items-center gap-4">
        <div className="flex items-center gap-2 md:gap-3 text-primary">
          <BatteryFull className="h-5 w-5 md:h-6 md:w-6 text-glow-primary" />
          <span className="font-mono text-sm md:text-lg hidden md:inline">100%</span>
        </div>
      </div>
    </header>
  );
}
