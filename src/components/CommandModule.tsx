'use client';

import { cn } from '@/lib/utils';
import { AlertTriangle, ScanSearch } from 'lucide-react';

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
  return (
    <div
      className={cn(
        'flex flex-col w-full transition-all duration-700 ease-in-out gap-2',
        isShrunken
          ? 'h-24 md:h-28 flex-shrink-0'
          : 'h-[70vh] md:h-[75vh]'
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
          <AlertTriangle className="h-16 w-16 mx-auto text-destructive text-glow-destructive" />
          <h2 className="font-headline text-4xl md:text-5xl font-bold mt-4 text-destructive text-glow-destructive">
            SOS SCAN
          </h2>
          <p className="text-muted-foreground text-destructive/80 mt-2">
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
          <ScanSearch className="h-10 w-10 mx-auto text-primary text-glow-primary" />
          <h3 className="font-headline text-2xl md:text-3xl font-bold mt-2 text-primary text-glow-primary">
            SURVIVAL ANALYSIS
          </h3>
          <p className="text-muted-foreground text-primary/80">
            MANUAL DATA COLLECTION AND ASSESSMENT
          </p>
        </div>
      </button>
    </div>
  );
}
