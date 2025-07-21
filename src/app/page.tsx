
'use client';

import { useState, useEffect } from 'react';
import { CommandModule } from '@/components/CommandModule';
import { Feed, DataItem } from '@/components/Feed';
import { StatusBar } from '@/components/StatusBar';
import { SosFlow } from '@/components/SosFlow';
import { AnalysisFlow } from '@/components/AnalysisFlow';
import { cn } from '@/lib/utils';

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
        {/* Feed is always visible at the top */}
        <div className="flex-shrink-0">
          <Feed
            dataItems={dataItems}
            isExpanded={isFeedExpanded}
            setIsExpanded={setIsFeedExpanded}
            activeFlow={activeFlow}
          />
        </div>

        {/* Main content area for flows or the command module */}
        <div className="flex-1 flex flex-col overflow-y-auto">
          {activeFlow === 'ready' && (
             <CommandModule
              activeFlow={activeFlow}
              isFeedExpanded={isFeedExpanded}
              onSosClick={() => handleFlowStart('sos')}
              onAnalysisClick={() => handleFlowStart('analysis')}
            />
          )}
          {activeFlow === 'sos' && (
            <SosFlow 
              addDataItem={addDataItem} 
              isOnline={isOnline} 
              onComplete={handleFlowComplete} 
            />
          )}
          {activeFlow === 'analysis' && (
            <AnalysisFlow
              dataItems={dataItems}
              setDataItems={setDataItems}
              addDataItem={addDataItem}
              isOnline={isOnline}
            />
          )}
        </div>

        {/* Command Module is at the bottom when a flow is active */}
        {activeFlow !== 'ready' && (
            <div className="flex-shrink-0">
                 <CommandModule
                    activeFlow={activeFlow}
                    isFeedExpanded={isFeedExpanded}
                    onSosClick={() => handleFlowStart('sos')}
                    onAnalysisClick={() => handleFlowStart('analysis')}
                />
            </div>
        )}
      </main>
    </div>
  );
}
