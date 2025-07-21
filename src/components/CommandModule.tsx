'use client';

import { cn } from '@/lib/utils';
import { AlertTriangle, BotMessageSquare } from 'lucide-react';

interface CommandModuleProps {
  isShrunken: boolean;
  onSosClick: () => void;
  onAnalysisClick: () => void;
}

export function CommandModule({
  isShrunken,
  onSosClick,
  onAnalysisClick,
}: CommandModuleProps) {
  if (isShrunken) {
    return (
        <div className="flex w-full gap-2 md:gap-4 animate-in fade-in duration-500">
            <button
                onClick={onSosClick}
                className={cn(
                  'group flex-grow w-full rounded-lg flex items-center justify-center text-center p-2 transition-all duration-300 h-16',
                  'bg-destructive/10 border border-destructive/50 hover:bg-destructive/20 hover:shadow-[0_0_20px_hsl(var(--destructive)/0.5)]'
                )}
            >
                <AlertTriangle className="h-6 w-6 text-destructive text-glow-destructive" />
                <h2 className="font-headline text-lg md:text-xl font-bold ml-3 text-destructive text-glow-destructive">
                    SOS SCAN
                </h2>
            </button>
            <button
                onClick={onAnalysisClick}
                className={cn(
                  'group flex-grow w-full rounded-lg flex items-center justify-center text-center p-2 transition-all duration-300 h-16',
                  'bg-primary/10 border border-primary/50 hover:bg-primary/20 hover:shadow-[0_0_20px_hsl(var(--primary)/0.5)]'
                )}
            >
                 <BotMessageSquare className="h-6 w-6 text-primary text-glow-primary" />
                 <h3 className="font-headline text-lg md:text-xl font-bold ml-3 text-primary text-glow-primary">
                    SURVIVAL ANALYSIS
                </h3>
            </button>
        </div>
    )
  }

  return (
    <div
      className={cn(
        'flex flex-col w-full transition-all duration-700 ease-in-out gap-2 flex-grow'
      )}
    >
      <button
        onClick={onSosClick}
        disabled={isShrunken}
        className={cn(
          'group flex-grow w-full rounded-lg flex flex-col items-center justify-center text-center p-4 transition-all duration-300 relative overflow-hidden',
          'bg-destructive/10 border border-destructive/50 hover:bg-destructive/20 hover:shadow-[0_0_20px_hsl(var(--destructive)/0.5)]',
          'disabled:pointer-events-none disabled:bg-transparent disabled:border-none'
        )}
      >
        <div
          className={cn(
            'transition-all duration-500 ease-in-out',
            isShrunken ? 'opacity-0 scale-50' : 'opacity-100'
          )}
        >
          <AlertTriangle className="h-12 w-12 mx-auto text-destructive text-glow-destructive" />
          <h2 className="font-headline text-2xl md:text-3xl font-bold mt-4 text-destructive text-glow-destructive">
            SOS SCAN
          </h2>
          <p className="text-sm text-destructive text-glow-destructive mt-2">
            IMMEDIATE THREAT AND RESOURCE SCAN
          </p>
        </div>
      </button>

      <button
        onClick={onAnalysisClick}
        disabled={isShrunken}
        className={cn(
          'group w-full rounded-lg flex flex-col items-center justify-center text-center p-4 transition-all duration-300 relative overflow-hidden',
          'bg-primary/10 border border-primary/50 hover:bg-primary/20 hover:shadow-[0_0_20px_hsl(var(--primary)/0.5)]',
          isShrunken
            ? 'h-0 border-none p-0'
            : 'h-1/4',
          'disabled:pointer-events-none disabled:bg-transparent'
        )}
      >
        <div
          className={cn(
            'transition-all duration-500 ease-in-out',
            isShrunken ? 'opacity-0 scale-50' : 'opacity-100'
          )}
        >
          <BotMessageSquare className="h-12 w-12 mx-auto text-primary text-glow-primary" />
          <h3 className="font-headline text-2xl md:text-3xl font-bold mt-2 text-primary text-glow-primary">
            SURVIVAL ANALYSIS
          </h3>
          <p className="text-sm text-muted-foreground text-primary/80 mt-2">
            MANUAL DATA COLLECTION AND ASSESSMENT
          </p>
        </div>
      </button>
    </div>
  );
}
