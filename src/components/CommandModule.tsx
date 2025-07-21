
'use client';

import { cn } from '@/lib/utils';
import { AlertTriangle, BotMessageSquare } from 'lucide-react';

interface CommandModuleProps {
  isFeedExpanded: boolean;
  activeFlow: 'ready' | 'sos' | 'analysis';
  onSosClick: () => void;
  onAnalysisClick: () => void;
}

export function CommandModule({
  isFeedExpanded,
  activeFlow,
  onSosClick,
  onAnalysisClick,
}: CommandModuleProps) {

  const isShrunken = isFeedExpanded || activeFlow !== 'ready';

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
        className={cn(
          'group flex-grow w-full rounded-lg flex flex-col items-center justify-center text-center p-4 transition-all duration-300 relative overflow-hidden',
          'bg-destructive/10 border border-destructive/50 hover:bg-destructive/20 hover:shadow-[0_0_20px_hsl(var(--destructive)/0.5)]',
          'h-[65%]'
        )}
      >
        <div
          className={cn('transition-all duration-500 ease-in-out')}
        >
          <AlertTriangle className="h-8 w-8 mx-auto text-destructive text-glow-destructive" />
          <h2 className="font-headline text-xl md:text-2xl font-bold mt-4 text-destructive text-glow-destructive">
            SOS SCAN
          </h2>
          <p className="text-xs text-destructive text-glow-destructive mt-2">
            IMMEDIATE THREAT AND RESOURCE SCAN
          </p>
        </div>
      </button>

      <button
        onClick={onAnalysisClick}
        className={cn(
          'group w-full rounded-lg flex flex-col items-center justify-center text-center p-4 transition-all duration-300 relative overflow-hidden',
          'bg-primary/10 border border-primary/50 hover:bg-primary/20 hover:shadow-[0_0_20px_hsl(var(--primary)/0.5)]',
          'h-[35%]'
        )}
      >
        <div
          className={cn('transition-all duration-500 ease-in-out')}
        >
          <BotMessageSquare className="h-8 w-8 mx-auto text-primary text-glow-primary" />
          <h3 className="font-headline text-xl md:text-2xl font-bold mt-2 text-primary text-glow-primary">
            SURVIVAL ANALYSIS
          </h3>
          <p className="text-xs text-muted-foreground text-primary/80 mt-2">
            MANUAL DATA COLLECTION AND ASSESSMENT
          </p>
        </div>
      </button>
    </div>
  );
}
