
'use client';

import { cn } from '@/lib/utils';
import { AlertTriangle, BotMessageSquare, XCircle } from 'lucide-react';

interface CommandModuleProps {
  isFeedExpanded: boolean;
  onSosClick: () => void;
  onAnalysisClick: () => void;
  onReadyClick: () => void;
  activeFlow: 'ready' | 'sos' | 'analysis';
}

export function CommandModule({
  isFeedExpanded,
  onSosClick,
  onAnalysisClick,
  onReadyClick,
  activeFlow,
}: CommandModuleProps) {

  // Collapsed view on main screen
  if (!isFeedExpanded && activeFlow === 'ready') {
    return (
       <div
        className={cn(
          'flex flex-col w-full transition-all duration-700 ease-in-out gap-2 flex-grow h-full'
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
          <AlertTriangle className="h-8 w-8 mx-auto text-destructive text-glow-destructive" />
          <h2 className="font-headline text-xl md:text-2xl font-bold mt-4 text-destructive text-glow-destructive">
            SOS SCAN
          </h2>
          <p className="text-xs text-destructive text-glow-destructive mt-2">
            IMMEDIATE THREAT AND RESOURCE SCAN
          </p>
        </button>

        <button
          onClick={onAnalysisClick}
          className={cn(
            'group w-full rounded-lg flex flex-col items-center justify-center text-center p-4 transition-all duration-300 relative overflow-hidden',
            'bg-primary/10 border border-primary/50 hover:bg-primary/20 hover:shadow-[0_0_20px_hsl(var(--primary)/0.5)]',
            'h-[35%]'
          )}
        >
          <BotMessageSquare className="h-8 w-8 mx-auto text-primary text-glow-primary" />
          <h3 className="font-headline text-xl md:text-2xl font-bold mt-2 text-primary text-glow-primary">
            SURVIVAL ANALYSIS
          </h3>
          <p className="text-xs text-muted-foreground text-primary/80 mt-2">
            MANUAL DATA COLLECTION AND ASSESSMENT
          </p>
        </button>
      </div>
    );
  }

  // Expanded view for all pages
  return (
      <div className="flex w-full gap-2 md:gap-4 animate-in fade-in duration-500">
          {activeFlow === 'analysis' ? (
              <button
                onClick={onReadyClick}
                className={cn(
                  'group flex-grow w-full rounded-lg flex items-center justify-center text-center p-2 transition-all duration-300 h-16',
                  'bg-secondary/10 border border-secondary/50 hover:bg-secondary/20 hover:shadow-[0_0_20px_hsl(var(--secondary)/0.5)]'
                )}
              >
                  <XCircle className="h-6 w-6 text-secondary" />
                  <h2 className="font-headline text-lg md:text-xl font-bold ml-3 text-secondary">
                      END ANALYSIS
                  </h2>
              </button>
          ) : (
             <button
                onClick={onSosClick}
                className={cn(
                  'group flex-grow w-full rounded-lg flex items-center justify-center text-center p-2 transition-all duration-300 h-16',
                  'bg-destructive/10 border border-destructive/50 hover:bg-destructive/20 hover:shadow-[0_0_20px_hsl(var(--destructive)/0.5)]',
                   activeFlow === 'sos' && 'pointer-events-none opacity-50'
                )}
                 disabled={activeFlow === 'sos'}
            >
                <AlertTriangle className="h-6 w-6 text-destructive text-glow-destructive" />
                <h2 className="font-headline text-lg md:text-xl font-bold ml-3 text-destructive text-glow-destructive">
                    SOS SCAN
                </h2>
            </button>
          )}

          <button
              onClick={onAnalysisClick}
              className={cn(
                'group flex-grow w-full rounded-lg flex items-center justify-center text-center p-2 transition-all duration-300 h-16',
                'bg-primary/10 border border-primary/50 hover:bg-primary/20 hover:shadow-[0_0_20px_hsl(var(--primary)/0.5)]',
                 activeFlow === 'analysis' && 'pointer-events-none opacity-50'
              )}
              disabled={activeFlow === 'analysis'}
          >
               <BotMessageSquare className="h-6 w-6 text-primary text-glow-primary" />
               <h3 className="font-headline text-lg md:text-xl font-bold ml-3 text-primary text-glow-primary">
                  SURVIVAL ANALYSIS
              </h3>
          </button>
      </div>
  )
}
