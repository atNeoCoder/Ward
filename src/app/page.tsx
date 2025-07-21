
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
    setIsFeedExpanded(false); 
  };
  
  const handleFlowComplete = () => {
    setActiveFlow('ready');
  };

  const addDataItem = (item: Omit<DataItem, 'id'>) => {
    setDataItems(prevItems => {
      const newItem: DataItem = {
        id: `data-${Date.now()}-${Math.random()}`,
        ...item
      };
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

  const renderActiveFlow = () => {
    switch (activeFlow) {
      case 'sos':
        return (
          <SosFlow 
            addDataItem={addDataItem} 
            isOnline={isOnline} 
            onComplete={handleFlowComplete} 
          />
        );
      case 'analysis':
        return (
          <AnalysisFlow
            dataItems={dataItems}
            setDataItems={setDataItems}
            addDataItem={addDataItem}
            isOnline={isOnline}
          />
        );
      case 'ready':
      default:
        return null;
    }
  };


  return (
    <div className="flex flex-col h-svh bg-background font-body text-foreground/90 overflow-hidden">
      <StatusBar onReset={handleReset} isOnline={isOnline} />

      <main className="flex-1 flex flex-col overflow-hidden p-2 md:p-4 gap-2 md:gap-4">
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

        <div className={cn(
          "flex-1 min-h-0", // This container now takes up the remaining space
          isFeedExpanded ? 'hidden' : 'flex flex-col' // It's hidden when feed is expanded, otherwise it's a flex container
        )}>
          {activeFlow === 'ready' ? (
            <CommandModule
              isFeedExpanded={isFeedExpanded}
              onSosClick={() => handleFlowStart('sos')}
              onAnalysisClick={() => handleFlowStart('analysis')}
            />
          ) : (
            <div className="overflow-y-auto min-h-0">
              {renderActiveFlow()}
            </div>
          )}
        </div>
        
      </main>
    </div>
  );
}
