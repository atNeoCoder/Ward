'use client';

import { useState, useEffect } from 'react';
import { CommandModule } from '@/components/CommandModule';
import { Feed, DataItem } from '@/components/Feed';
import { StatusBar } from '@/components/StatusBar';

export default function Home() {
  const [activeFlow, setActiveFlow] = useState<'ready' | 'sos' | 'analysis'>('ready');
  const [dataItems, setDataItems] = useState<DataItem[]>([]);
  const [isOnline, setIsOnline] = useState(true);
  const [isFeedExpanded, setIsFeedExpanded] = useState(false);

  // Add initial hint message to the feed
  useEffect(() => {
    if (dataItems.length === 0) {
      setDataItems([
        {
          id: 'hint-1',
          type: 'hint',
          content: 'STATUS: <span class="text-accent font-semibold">Ready</span>. Press <span class="text-destructive font-semibold">SOS SCAN</span> for immediate analysis or <span class="text-primary font-semibold">SURVIVAL ANALYSIS</span> for manual data collection.<br/>LAST TRANSMISSION: <span class="text-accent font-semibold">None. SYSTEM NOMINAL.</span>',
        },
      ]);
    }
  }, [dataItems.length]);

  const handleFlowStart = (flow: 'sos' | 'analysis') => {
    setActiveFlow(flow);
    setIsFeedExpanded(true); // Always expand on flow start
  };
  
  const handleFlowComplete = () => {
    setActiveFlow('ready');
    // We don't change isFeedExpanded here, user can collapse manually
  };

  const addDataItem = (item: Omit<DataItem, 'id'>) => {
    setDataItems(prevItems => {
      const newItem: DataItem = {
        id: `data-${Date.now()}-${Math.random()}`,
        ...item
      };
      // Add new items to the top, and remove any hints
      return [newItem, ...prevItems.filter(i => i.type !== 'hint')];
    });
  };
  
  const handleLogReset = () => {
    setDataItems([
        {
          id: 'hint-reset',
          type: 'hint',
          content: 'STATUS: <span class="text-accent font-semibold">Ready</span>. Press <span class="text-destructive font-semibold">SOS SCAN</span> for immediate analysis or <span class="text-primary font-semibold">SURVIVAL ANALYSIS</span> for manual data collection.<br/>LAST TRANSMISSION: <span class="text-accent font-semibold">None. SYSTEM NOMINAL.</span>',
        },
      ]);
    setActiveFlow('ready');
    setIsFeedExpanded(false);
  }

  return (
    <div className="flex flex-col h-svh bg-background font-body text-foreground/90 overflow-hidden">
      <StatusBar isOnline={isOnline} onLogReset={handleLogReset} />

      <main className="flex-1 flex flex-col overflow-hidden p-2 md:p-4 gap-2 md:gap-4">
        {/* The CommandModule and Feed are now siblings, and their visibility/layout is controlled by their internal state and props */}
        
        <div className="flex-shrink-0">
          <Feed
            activeFlow={activeFlow}
            dataItems={dataItems}
            setDataItems={setDataItems}
            addDataItem={addDataItem}
            isOnline={isOnline}
            onFlowComplete={handleFlowComplete}
            isExpanded={isFeedExpanded}
            setIsExpanded={setIsFeedExpanded}
          />
        </div>

        <div className="flex-1 flex flex-col overflow-hidden">
            <CommandModule
              activeFlow={activeFlow}
              isFeedExpanded={isFeedExpanded}
              onSosClick={() => handleFlowStart('sos')}
              onAnalysisClick={() => handleFlowStart('analysis')}
            />
        </div>

      </main>
    </div>
  );
}
