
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
  const [isSosScanning, setIsSosScanning] = useState(false);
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
      // Filter out hints and results before adding new item, they will be re-added or handled separately
      const existingData = prevItems.filter(i => i.type !== 'hint');
      return [newItem, ...existingData];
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
    setIsSosScanning(false);
  }

  const renderMainContent = () => {
    switch (activeFlow) {
      case 'sos':
        return (
          <SosFlow 
            addDataItem={addDataItem} 
            isOnline={isOnline} 
            onComplete={handleFlowComplete} 
            setIsScanning={setIsSosScanning}
          />
        );
      case 'analysis':
        return (
           <div className="flex-1 overflow-y-auto min-h-0">
             <AnalysisFlow
                dataItems={dataItems}
                setDataItems={setDataItems}
                addDataItem={addDataItem}
                isOnline={isOnline}
              />
           </div>
        );
      case 'ready':
      default:
        // When ready, the main content area is for the large command module
        // If feed is expanded, this area will be empty (flex-grow-0)
        return (
            <div className={cn("flex-1 flex flex-col", isFeedExpanded ? "flex-grow-0" : "min-h-0")}>
              <CommandModule
                  isFeedExpanded={isFeedExpanded || activeFlow !== 'ready'}
                  onSosClick={() => handleFlowStart('sos')}
                  onAnalysisClick={() => handleFlowStart('analysis')}
              />
            </div>
        );
    }
  };

  // If SOS flow is in scanning/loading stage, render it exclusively.
  if (isSosScanning) {
    return (
      <div className="flex flex-col h-svh bg-background">
        <SosFlow 
          addDataItem={addDataItem} 
          isOnline={isOnline} 
          onComplete={handleFlowComplete} 
          setIsScanning={setIsSosScanning}
        />
      </div>
    );
  }

  return (
    <div className="flex flex-col h-svh bg-background font-body text-foreground/90 overflow-hidden">
      <StatusBar onReset={handleReset} isOnline={isOnline} />

      <main className="flex-1 flex flex-col overflow-hidden p-2 md:p-4 gap-2 md:gap-4">
        {/* Feed container */}
        <div className={cn(
          "flex-shrink-0 transition-all duration-500", 
          isFeedExpanded && "flex-grow min-h-0"
        )}>
          <Feed
            dataItems={dataItems}
            isExpanded={isFeedExpanded}
            setIsExpanded={setIsFeedExpanded}
          />
        </div>

        {/* This container holds the active flow OR the large command module */}
        <div className={cn(
          "flex-1 flex flex-col min-h-0",
          activeFlow === 'analysis' && 'overflow-hidden' // Prevent double scrollbars
        )}>
           {renderMainContent()}
        </div>
        
        {/* CommandModule is rendered at the bottom only when a flow is active */}
        {activeFlow !== 'ready' && (
            <div className="flex-shrink-0">
                <CommandModule
                    isFeedExpanded={true} // It should always be compact when a flow is active
                    onSosClick={() => handleFlowStart('sos')}
                    onAnalysisClick={() => handleFlowStart('analysis')}
                />
            </div>
        )}
      </main>
    </div>
  );
}
