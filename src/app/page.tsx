
'use client';

import { useState, useEffect, useCallback } from 'react';
import { CommandModule } from '@/components/CommandModule';
import { Feed, DataItem } from '@/components/Feed';
import { StatusBar } from '@/components/StatusBar';
import { SosFlow } from '@/components/SosFlow';
import { AnalysisFlow } from '@/components/AnalysisFlow';
import { cn } from '@/lib/utils';
import { Loader2 } from 'lucide-react';

export default function Home() {
  const [activeFlow, setActiveFlow] = useState<'ready' | 'sos' | 'analysis' | 'loading'>('ready');
  const [dataItems, setDataItems] = useState<DataItem[]>([]);
  const [isOnline, setIsOnline] = useState(true);
  const [isFeedExpanded, setIsFeedExpanded] = useState(false);
  const [isLoading, setIsLoading] = useState(false);


  const getInitialHint = (): DataItem => ({
    id: `hint-${Date.now()}`,
    type: 'hint',
    content: 'STATUS: <span class="text-accent font-semibold">Ready</span>. Press <span class="text-destructive font-semibold">SOS SCAN</span> for immediate analysis or <span class="text-primary font-semibold">SURVIVAL ANALYSIS</span> for manual data collection.<br/>LAST TRANSMISSION: <span class="text-accent font-semibold">None. SYSTEM NOMINAL.</span>',
  });

  // Add initial hint message to the feed
  useEffect(() => {
    if (dataItems.length === 0) {
      setDataItems([getInitialHint()]);
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const addDataItem = useCallback((item: Omit<DataItem, 'id'>) => {
    setDataItems(prevItems => {
      const newItem: DataItem = {
        id: `data-${Date.now()}-${Math.random()}`,
        ...item
      };
      // Add new item to the top of the list
      const filteredPrevItems = prevItems.filter(i => i.type !== 'hint');
      return [newItem, ...filteredPrevItems];
    });
  }, []);
  
  const handleFlowStart = (flow: 'sos' | 'analysis') => {
    setActiveFlow(flow);
  };
  
  const resetFlow = useCallback(() => {
    setActiveFlow('ready');
    setIsFeedExpanded(false);
  }, []);

  const handleReset = useCallback(() => {
    setDataItems([getInitialHint()]);
    resetFlow();
  }, [resetFlow])

  const renderActiveFlow = () => {
    switch (activeFlow) {
      case 'sos':
        return (
          <SosFlow
            onComplete={resetFlow}
            addDataItem={addDataItem}
            isOnline={isOnline}
            setLoading={setIsLoading}
          />
        );
      case 'analysis':
        return (
          <AnalysisFlow
            dataItems={dataItems.filter(i => ['photo', 'video', 'text', 'voice'].includes(i.type))}
            addDataItem={addDataItem}
            isOnline={isOnline}
            setLoading={setIsLoading}
            isLoading={isLoading}
          />
        );
       case 'loading':
         return (
           <div className="w-full h-full flex flex-col items-center justify-center bg-black/50 rounded-lg hud-border border-primary/50 animate-in fade-in p-4">
             <div className="flex flex-col items-center justify-center h-full text-center text-primary">
               <Loader2 className="h-16 w-16 animate-spin text-glow-primary" />
               <p className="mt-4 font-headline text-2xl">GENERATING REPORT...</p>
               <p className="text-muted-foreground">The AI is processing collected data.</p>
               <p className="mt-2 text-sm text-foreground/50">Using model: {isOnline ? 'GEMINI' : 'GEMMA'}</p>
             </div>
           </div>
         );
      case 'ready':
      default:
        // When ready, we show the command module. The layout CSS handles the sizing.
        return null;
    }
  };


  return (
    <div className="flex flex-col h-svh bg-background font-body text-foreground/90 overflow-hidden">
      <StatusBar onReset={handleReset} isOnline={isOnline} setIsOnline={setIsOnline} />

      <main className="flex-1 flex flex-col overflow-hidden p-2 md:p-4 gap-2 md:gap-4">
        <div className={cn(
          "transition-all duration-500",
          isFeedExpanded ? "flex-1 min-h-0" : "flex-shrink-0"
        )}>
          <Feed
            dataItems={dataItems}
            isExpanded={isFeedExpanded}
            setIsExpanded={setIsFeedExpanded}
          />
        </div>

        <div className={cn(
            "flex flex-col transition-all duration-500 min-h-0",
            !isFeedExpanded && activeFlow === 'ready' ? "flex-1" : "flex-shrink-0",
            activeFlow === 'analysis' && "flex-1 overflow-y-auto"
        )}>
           {activeFlow === 'analysis' ? (
             <AnalysisFlow
                dataItems={dataItems.filter(i => ['photo', 'video', 'text', 'voice'].includes(i.type))}
                addDataItem={addDataItem}
                isOnline={isOnline}
                setLoading={setIsLoading}
                isLoading={isLoading}
              />
           ) : isLoading ? (
              <div className="w-full h-full flex flex-col items-center justify-center bg-black/50 rounded-lg hud-border border-primary/50 animate-in fade-in p-4">
                <div className="flex flex-col items-center justify-center h-full text-center text-primary">
                  <Loader2 className="h-16 w-16 animate-spin text-glow-primary" />
                  <p className="mt-4 font-headline text-2xl">GENERATING REPORT...</p>
                  <p className="text-muted-foreground">The AI is processing collected data.</p>
                  <p className="mt-2 text-sm text-foreground/50">Using model: {isOnline ? 'GEMINI' : 'GEMMA'}</p>
                </div>
              </div>
            ) : (
             <div className="flex-grow flex flex-col">
                 <CommandModule
                    isFeedExpanded={isFeedExpanded}
                    onSosClick={() => handleFlowStart('sos')}
                    onAnalysisClick={() => handleFlowStart('analysis')}
                  />
             </div>
            )
          }
        </div>
      </main>
    </div>
  );
}
