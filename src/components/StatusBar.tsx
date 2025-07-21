'use client';

import { useState } from 'react';
import { BatteryFull, Settings, AlertTriangle } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from './ui/button';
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


interface StatusBarProps {
  isOnline: boolean;
  onLogReset: () => void;
}

export function StatusBar({ isOnline, onLogReset }: StatusBarProps) {
  const [isResetDialogOpen, setIsResetDialogOpen] = useState(false);

  const handleReset = () => {
    onLogReset();
    setIsResetDialogOpen(false);
  }

  return (
    <>
      <header className="flex items-center justify-between p-2 md:px-3 w-full h-14 flex-shrink-0 text-muted-foreground hud-border border-t-0 border-x-0">
        <div className="flex items-center gap-4">
          <Button variant="ghost" className="p-0 h-auto hover:bg-transparent" onClick={() => window.location.reload()}>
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
        <div className="flex items-center gap-2">
            <AlertDialog>
                <AlertDialogTrigger asChild>
                    <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-foreground">
                        <Settings />
                    </Button>
                </AlertDialogTrigger>
                <AlertDialogContent className="hud-border">
                    <AlertDialogHeader>
                        <AlertDialogTitle className="font-headline text-2xl text-primary text-glow-primary">System Settings</AlertDialogTitle>
                        <AlertDialogDescription>
                            Use these settings to manage the application state. Changes can be critical.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    
                    <AlertDialog open={isResetDialogOpen} onOpenChange={setIsResetDialogOpen}>
                        <AlertDialogTrigger asChild>
                            <Button variant="destructive" className="w-full">
                                <AlertTriangle className="mr-2" /> Reset Event Log
                            </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent className="hud-border border-destructive">
                            <AlertDialogHeader>
                                <AlertDialogTitle className="font-headline text-2xl text-destructive text-glow-destructive">Confirm Log Reset</AlertDialogTitle>
                                <AlertDialogDescription>
                                   This is a critical action. Resetting the event log is irreversible and will permanently delete all recorded data from this session. This could be dangerous if you are in an active survival situation. Only proceed if you are starting a completely new scenario.
                                </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                                <AlertDialogCancel>Cancel</AlertDialogCancel>
                                <AlertDialogAction onClick={handleReset} className="bg-destructive hover:bg-destructive/90">
                                    Confirm Reset
                                </AlertDialogAction>
                            </AlertDialogFooter>
                        </AlertDialogContent>
                    </AlertDialog>

                    <AlertDialogFooter>
                        <AlertDialogCancel>Close</AlertDialogCancel>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>


            <div className="flex items-center gap-2 md:gap-3 text-primary">
            <BatteryFull className="h-5 w-5 md:h-6 md:w-6 text-glow-primary" />
            <span className="font-mono text-sm md:text-lg hidden md:inline">100%</span>
            </div>
        </div>
      </header>
    </>
  );
}
