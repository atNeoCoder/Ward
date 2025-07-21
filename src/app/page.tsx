'use client';

import { useState } from 'react';
import { CommandModule } from '@/components/CommandModule';
import { Feed } from '@/components/Feed';
import { StatusBar } from '@/components/StatusBar';

export default function Home() {
  const [view, setView] = useState<'ready' | 'sos' | 'analysis'>('ready');

  const handleSos = () => setView('sos');
  const handleAnalysis = () => setView('analysis');
  const handleReset = () => setView('ready');

  const isActionActive = view !== 'ready';

  return (
    <div className="flex flex-col h-svh bg-background font-body text-foreground/90 overflow-hidden">
      <StatusBar onReset={handleReset} showReset={isActionActive} />
      <main className="flex-grow flex flex-col-reverse overflow-hidden relative p-2 md:p-4">
        <CommandModule
          isShrunken={isActionActive}
          onSosClick={handleSos}
          onAnalysisClick={handleAnalysis}
        />
        <Feed activeFlow={isActionActive ? view : null} />
      </main>
    </div>
  );
}
