'use client';

import { useState, useEffect } from 'react';
import { CommandModule } from '@/components/CommandModule';
import { Feed, DataItem } from '@/components/Feed';
import { StatusBar } from '@/components/StatusBar';
import { cn } from '@/lib/utils';

export default function Home() {
  const [view, setView] = useState<'ready' | 'sos' | 'analysis'>('ready');
  const [dataItems, setDataItems] = useState<DataItem[]>([]);
  const [isOnline, setIsOnline] = useState(true);

  // Add initial hint message to the feed
  useEffect(() => {
    if (view === 'ready' && dataItems.length === 0) {
      setDataItems([
        {
          id: 'hint-1',
          type: 'hint',
          content: 'STATUS: Ready. Press SOS SCAN for immediate environmental analysis or SURVIVAL ANALYSIS for manual data collection.',
        },
      ]);
    }
    // Only run once on mount for the initial message
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSos = () => {
    setDataItems([]); // Clear previous data/hints
    setView('sos');
  }
  const handleAnalysis = () => {
    // Keep existing data items, but remove hints
    setDataItems(prev => prev.filter(item => item.type !== 'hint'));
    setView('analysis');
  }

  const handleReset = () => {
    setDataItems([
      {
        id: 'hint-1',
        type: 'hint',
        content: 'STATUS: Ready. Press SOS SCAN for immediate environmental analysis or SURVIVAL ANALYSIS for manual data collection.',
      },
    ]);
    setView('ready');
  };

  const addDataItem = (item: DataItem) => {
    setDataItems(prevItems => [...prevItems, item]);
  };

  const isActionActive = view !== 'ready';

  return (
    <div className="flex flex-col h-svh bg-background font-body text-foreground/90 overflow-hidden">
      <StatusBar onReset={handleReset} showReset={isActionActive} isOnline={isOnline} />
      <main className="flex-grow flex flex-col overflow-hidden relative p-2 md:p-4 gap-2 md:gap-4">
        
        {/* Top-aligned CommandModule when an action is active */}
        {isActionActive && (
           <div className="flex-shrink-0">
             <CommandModule
                isShrunken={true}
                onSosClick={handleSos}
                onAnalysisClick={handleAnalysis}
             />
           </div>
        )}

        <Feed
          activeFlow={view}
          dataItems={dataItems}
          setDataItems={setDataItems}
          onSosComplete={handleReset}
          addDataItem={addDataItem}
          isOnline={isOnline}
        />
        
        {/* Main CommandModule on 'ready' screen */}
        {!isActionActive && (
          <CommandModule
            isShrunken={false}
            onSosClick={handleSos}
            onAnalysisClick={handleAnalysis}
          />
        )}
      </main>
    </div>
  );
}
