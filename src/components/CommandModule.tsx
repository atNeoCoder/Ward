
'use client';

import { cn } from '@/lib/utils';
import { AlertTriangle, BotMessageSquare, XCircle } from 'lucide-react';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { Button } from './ui/button';

interface CommandModuleProps {
  isFeedExpanded: boolean;
  onSosClick: () => void;
  onAnalysisClick: () => void;
  onCancel: () => void;
  activeFlow: 'ready' | 'sos' | 'analysis';
}

export function CommandModule({
  isFeedExpanded,
  onSosClick,
  onAnalysisClick,
  onCancel,
  activeFlow,
}: CommandModuleProps) {

  // Collapsed view on main screen (large buttons)
  if (!isFeedExpanded && activeFlow === 'ready') {
    return (
       <div
        className={cn(
          'flex flex-col w-full transition-all duration-700 ease-in-out gap-2 flex-grow h-full'
        )}
      >
        <button
          onClick={onAnalysisClick}
          className={cn(
            'group w-full rounded-lg flex flex-col items-center justify-center text-center p-4 transition-all duration-300 relative overflow-hidden',
            'bg-primary/10 border border-primary/50 hover:bg-primary/20 hover:shadow-[0_0_20px_hsl(var(--primary)/0.5)]',
            'h-[65%]'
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

         <AlertDialog>
            <AlertDialogTrigger asChild>
                <button
                className={cn(
                    'group flex-grow w-full rounded-lg flex flex-col items-center justify-center text-center p-4 transition-all duration-300 relative overflow-hidden',
                    'bg-destructive/10 border border-destructive/50 hover:bg-destructive/20 hover:shadow-[0_0_20px_hsl(var(--destructive)/0.5)]',
                    'h-[35%]'
                )}
                >
                <AlertTriangle className="h-8 w-8 mx-auto text-destructive text-glow-destructive" />
                <h2 className="font-headline text-xl md:text-2xl font-bold mt-4 text-destructive text-glow-destructive">
                    SEND SOS SIGNAL
                </h2>
                <p className="text-xs text-destructive text-glow-destructive mt-2">
                    IMMEDIATE EMERGENCY PROTOCOL
                </p>
                </button>
            </AlertDialogTrigger>
            <AlertDialogContent>
                <AlertDialogHeader>
                <AlertDialogTitle>Confirm SOS Signal?</AlertDialogTitle>
                <AlertDialogDescription>
                    This will immediately start a video scan and send a distress signal to emergency services.
                    Only proceed if you are in a genuine emergency.
                </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                <AlertDialogCancel>Cancel</AlertDialogCancel>
                <AlertDialogAction onClick={onSosClick}>
                    Confirm SOS
                </AlertDialogAction>
                </AlertDialogFooter>
            </AlertDialogContent>
         </AlertDialog>

      </div>
    );
  }

  // Persistent small buttons for other states (feed expanded, analysis flow active, sos active)
  const showSmallButtons = isFeedExpanded || activeFlow === 'sos' || activeFlow === 'analysis';
  
  if (!showSmallButtons) return null;

  return (
      <div className="flex w-full gap-2 md:gap-4 animate-in fade-in duration-500">
        {activeFlow === 'analysis' ? (
             <Button onClick={onCancel} variant="outline" size="lg" className="w-full font-headline text-xl">
                <XCircle className="mr-2" />
                Cancel Analysis
            </Button>
        ) : (
           <>
             <AlertDialog>
                <AlertDialogTrigger asChild>
                    <button
                        className={cn(
                        'group flex-grow w-full rounded-lg flex items-center justify-center text-center p-2 transition-all duration-300 h-16',
                        'bg-destructive/10 border border-destructive/50 hover:bg-destructive/20 hover:shadow-[0_0_20px_hsl(var(--destructive)/0.5)]',
                        activeFlow === 'sos' && 'pointer-events-none opacity-50'
                        )}
                        disabled={activeFlow === 'sos'}
                    >
                        <AlertTriangle className="h-6 w-6 text-destructive text-glow-destructive" />
                        <h2 className="font-headline text-lg md:text-xl font-bold ml-3 text-destructive text-glow-destructive">
                            SOS
                        </h2>
                    </button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Confirm SOS Signal?</AlertDialogTitle>
                        <AlertDialogDescription>
                            This will immediately start a video scan and send a distress signal to emergency services.
                            Only proceed if you are in a genuine emergency.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction onClick={onSosClick}>
                            Confirm SOS
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>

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
                    SURVIVAL
                </h3>
            </button>
           </>
        )}
      </div>
  )
}
