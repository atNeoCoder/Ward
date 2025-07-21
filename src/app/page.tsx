'use client';

import { useState, useEffect } from 'react';
import { CommandModule } from '@/components/CommandModule';
import { Feed, DataItem } from '@/components/Feed';
import { StatusBar } from '@/components/StatusBar';

export default function Home() {
  const [view, setView] = useState<'ready' | 'sos' | 'analysis'>('ready');
  const [dataItems, setDataItems] = useState<DataItem[]>([]);
  const [isOnline, setIsOnline] = useState(true);

  // Add initial hint message to the feed
  useEffect(() => {
    const hasHint = dataItems.some(item => item.type === 'hint');
    if (view === 'ready' && !hasHint) {
      setDataItems(prev => [
        {
          id: 'hint-1',
          type: 'hint',
          content: 'STATUS: <span class="text-accent font-semibold">Ready</span>. Press <span class="text-destructive font-semibold">SOS SCAN</span> for immediate analysis or <span class="text-primary font-semibold">SURVIVAL ANALYSIS</span> for manual data collection.<br/>LAST TRANSMISSION: <span class="text-accent font-semibold">None. SYSTEM NOMINAL.</span>',
        },
        ...prev.filter(item => item.type !== 'hint')
      ]);
    }
  }, [view, dataItems]);


  const handleSos = () => {
    // Keep existing data items, but remove hints
    setDataItems(prev => prev.filter(item => item.type !== 'hint'));
    setView('sos');
  }
  const handleAnalysis = () => {
    // Keep existing data items, but remove hints
    setDataItems(prev => prev.filter(item => item.type !== 'hint'));
    setView('analysis');
  }

  const handleReset = () => {
    // On reset, we go back to the 'ready' view but keep the data.
    // We will re-add the hint if no other data exists.
    setView('ready');
  };

  const addDataItem = (item: Omit<DataItem, 'id'>) => {
    setDataItems(prevItems => {
        const newItem: DataItem = {
            id: `data-${Date.now()}-${Math.random()}`,
            ...item
        };
        // Remove hints when real data is added
        if(item.type !== 'hint'){
            return [...prevItems.filter(i => i.type !== 'hint'), newItem];
        }
        return [...prevItems, newItem];
    });
  };

  const isActionActive = view !== 'ready';

  return (
    <div className="flex flex-col h-svh bg-background font-body text-foreground/90 overflow-hidden">
      <StatusBar isOnline={isOnline} onReset={handleReset} showReset={isActionActive} />
      
      <main className="flex-1 flex flex-col overflow-hidden p-2 md:p-4 gap-2 md:gap-4">
        {isActionActive ? (
          <>
            <div className="flex-shrink-0">
                <CommandModule
                    isShrunken={true}
                    onSosClick={handleSos}
                    onAnalysisClick={handleAnalysis}
                />
            </div>
            <Feed
                activeFlow={view}
                dataItems={dataItems}
                setDataItems={setDataItems}
                addDataItem={addDataItem}
                isOnline={isOnline}
                onSosComplete={handleReset}
            />
          </>
        ) : (
          <div className="flex-1 flex flex-col justify-end">
             <div className="mb-auto p-2">
                 <Feed
                    activeFlow={view}
                    dataItems={dataItems}
                    setDataItems={setDataItems}
                    addDataItem={addDataItem}
                    isOnline={isOnline}
                    onSosComplete={handleReset}
                />
            </div>
            <div className="flex-grow flex flex-col">
                <CommandModule
                    isShrunken={false}
                    onSosClick={handleSos}
                    onAnalysisClick={handleAnalysis}
                />
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
