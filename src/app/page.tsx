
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
  const [activeFlow, setActiveFlow] = useState<'ready' | 'sos' | 'analysis'>('ready');
  const [dataItems, setDataItems] = useState<DataItem[]>([]);
  const [isOnline, setIsOnline] = useState(true);
  const [isFeedExpanded, setIsFeedExpanded] = useState(false);
  const [isLoading, setIsLoading] = useState(false);


  const getInitialHint = (): DataItem => ({
    id: `hint-${Date.now()}`,
    type: 'hint',
    content: 'STATUS: <span class="text-accent font-semibold">Ready</span>. Press <span class="text-destructive font-semibold">SOS SCAN</span> for immediate analysis or <span class="text-primary font-semibold">SURVIVAL ANALYSIS</span> for manual data collection.<br/>LAST TRANSMISSION: <span class="text-accent font-semibold">None. SYSTEM NOMINAL.</span>',
  });

  useEffect(() => {
    setDataItems([getInitialHint()]);
  }, []);

  const addDataItem = useCallback((item: Omit<DataItem, 'id'>) => {
    setDataItems(prevItems => {
      const newItem: DataItem = {
        id: `data-${Date.now()}-${Math.random()}`,
        ...item
      };
      
      const initialHintIndex = prevItems.findIndex(i => i.id.startsWith('hint-'));
      if (initialHintIndex !== -1) {
        const otherItems = [...prevItems];
        otherItems.splice(initialHintIndex, 1);
        return [newItem, ...otherItems, prevItems[initialHintIndex]];
      }
      return [newItem, ...prevItems];
    });
  }, []);
  
  const handleFlowStart = (flow: 'sos' | 'analysis') => {
    setActiveFlow(flow);
    if (flow === 'analysis' && !isFeedExpanded) {
      setIsFeedExpanded(true);
    }
  };
  
  const resetFlow = useCallback(() => {
    setActiveFlow('ready');
    // We don't reset isFeedExpanded here to allow user to view the log.
  }, []);

  const handleReset = useCallback(() => {
    setDataItems([getInitialHint()]);
    setActiveFlow('ready');
    setIsFeedExpanded(false);
  }, [])

  const renderMainContent = () => {
    if (isLoading) {
      return (
         <div className="w-full h-full flex flex-col items-center justify-center bg-black/50 rounded-lg hud-border border-primary/50 animate-in fade-in p-4">
           <div className="flex flex-col items-center justify-center h-full text-center text-primary">
             <Loader2 className="h-16 w-16 animate-spin text-glow-primary" />
             <p className="mt-4 font-headline text-2xl">PROCESSING...</p>
             <p className="text-muted-foreground">The AI is analyzing collected data.</p>
             <p className="mt-2 text-sm text-foreground/50">Using model: {isOnline ? 'GEMINI' : 'GEMMA'}</p>
           </div>
         </div>
       );
    }
    
    if (activeFlow === 'sos') {
      return (
        <SosFlow
          onComplete={resetFlow}
          addDataItem={addDataItem}
          isOnline={isOnline}
          setLoading={setIsLoading}
        />
      );
    }

    if (activeFlow === 'analysis') {
      return (
        <AnalysisFlow
          dataItems={dataItems.filter(i => ['photo', 'video', 'text', 'voice', 'result'].includes(i.type))}
          addDataItem={addDataItem}
          isOnline={isOnline}
          setLoading={setIsLoading}
          isLoading={isLoading}
        />
      );
    }
    
    // In 'ready' state, we show the command module if the feed isn't expanded.
    if (activeFlow === 'ready' && !isFeedExpanded) {
       return (
          <CommandModule
            isFeedExpanded={isFeedExpanded}
            onSosClick={() => handleFlowStart('sos')}
            onAnalysisClick={() => handleFlowStart('analysis')}
            onReadyClick={resetFlow}
            activeFlow={activeFlow}
          />
       )
    }

    return null;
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
            // This is the key part: when feed is NOT expanded, this container should grow to fill space
            !isFeedExpanded ? "flex-1" : "flex-shrink-0",
            // When feed IS expanded, this container will hold the analysis flow or be hidden
            isFeedExpanded && activeFlow === 'analysis' && "flex-1"
        )}>
          <div className={cn(
            "flex-grow flex flex-col overflow-y-auto",
            // This ensures content is centered ONLY when it's supposed to be (like the loading spinner)
            (activeFlow !== 'analysis' || isLoading) && 'justify-center'
          )}>
            {renderMainContent()}
          </div>
        </div>
          
        {/* This CommandModule is for the bottom of the screen when feed is expanded OR in analysis mode */}
        <div className={cn(
          "flex-shrink-0 pt-2",
          // Hide if we are in the initial 'ready' state and the feed is collapsed, as buttons are in the main content area.
          (activeFlow === 'ready' && !isFeedExpanded) && "hidden",
          isLoading && "hidden"
        )}>
          <CommandModule
            isFeedExpanded={isFeedExpanded}
            onSosClick={() => handleFlowStart('sos')}
            onAnalysisClick={() => handleFlowStart('analysis')}
            onReadyClick={resetFlow}
            activeFlow={activeFlow}
          />
        </div>
      </main>
    </div>
  );
}
