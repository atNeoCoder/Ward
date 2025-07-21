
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
    setIsFeedExpanded(false); // Collapse feed when starting a flow for better focus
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
  
  const handleReset = () => {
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
      <StatusBar onReset={handleReset} isOnline={isOnline} />

      <main className="flex-1 flex flex-col overflow-hidden p-2 md:p-4 gap-2 md:gap-4">
        {/* Feed is always visible at the top */}
        <div className={cn(
            "flex-shrink-0", 
            isFeedExpanded && "flex-grow min-h-0"
        )}>
          <Feed
            dataItems={dataItems}
            isExpanded={isFeedExpanded}
            setIsExpanded={setIsFeedExpanded}
          />
        </div>

        {/* Main content area for flows or the command module */}
        <div className={cn("flex flex-col overflow-y-auto",
            isFeedExpanded ? 'hidden' : 'flex-1'
        )}>
          {activeFlow === 'ready' && (
             <CommandModule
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
         {activeFlow !== 'ready' && !isFeedExpanded && (
            <div className="flex-shrink-0 mt-auto">
               <CommandModule
                isFeedExpanded={true} // Force shrunken view
                onSosClick={() => handleFlowStart('sos')}
                onAnalysisClick={() => handleFlowStart('analysis')}
              />
            </div>
        )}
      </main>
    </div>
  );
}
