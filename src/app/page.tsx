'use client';

import { useState } from 'react';
import { CommandModule } from '@/components/CommandModule';
import { Feed, DataItem } from '@/components/Feed';
import { StatusBar } from '@/components/StatusBar';

export default function Home() {
  const [view, setView] = useState<'ready' | 'sos' | 'analysis'>('ready');
  const [dataItems, setDataItems] = useState<DataItem[]>([]);
  const [isOnline, setIsOnline] = useState(true);

  const handleSos = () => setView('sos');
  const handleAnalysis = () => setView('analysis');
  const handleReset = () => setView('ready');

  const addSosData = (item: DataItem) => {
    setDataItems(prevItems => [...prevItems, item]);
  };

  const isActionActive = view !== 'ready';

  return (
    <div className="flex flex-col h-svh bg-background font-body text-foreground/90 overflow-hidden">
      <StatusBar onReset={handleReset} showReset={isActionActive} isOnline={isOnline} />
      <main className="flex-grow flex flex-col-reverse overflow-hidden relative p-2 md:p-4">
        <CommandModule
          isShrunken={isActionActive}
          onSosClick={handleSos}
          onAnalysisClick={handleAnalysis}
        />
        <Feed
          activeFlow={isActionActive ? view : null}
          dataItems={dataItems}
          setDataItems={setDataItems}
          onSosComplete={handleReset}
          addSosData={addSosData}
          isOnline={isOnline}
        />
      </main>
    </div>
  );
}
