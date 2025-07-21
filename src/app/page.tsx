
'use client';

import { useState, useEffect, useCallback } from 'react';
import { CommandModule } from '@/components/CommandModule';
import { Feed, DataItem } from '@/components/Feed';
import { StatusBar } from '@/components/StatusBar';
import { SosFlow } from '@/components/SosFlow';
import { AnalysisFlow } from '@/components/AnalysisFlow';
import { cn } from '@/lib/utils';
import { Loader2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { IncomingTransmissionDialog } from '@/components/IncomingTransmissionDialog';


const RESCUE_MESSAGES = [
  'Signal received. Dispatching assessment drone. Stand by.',
  'Rescue team en route. Estimated arrival: 4 hours. Conserve resources.',
  'Weather cell detected in your area. Seek immediate shelter.',
  'Drone overhead. Visual confirmation established. Moving to extraction phase.',
  'Extraction point designated: 2km North of your position. Proceed with caution.',
];

export default function Home() {
  const [activeFlow, setActiveFlow] = useState<'ready' | 'sos' | 'analysis'>('ready');
  const [dataItems, setDataItems] = useState<DataItem[]>([]);
  const [isOnline, setIsOnline] = useState(true);
  const [isFeedExpanded, setIsFeedExpanded] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [transmission, setTransmission] = useState<{ title: string; message: string } | null>(null);
  const { toast } = useToast();


  const getInitialHint = (): DataItem => ({
    id: `hint-${Date.now()}`,
    type: 'hint',
    content: 'STATUS: <span class="text-accent font-semibold">Ready</span>. Press <span class="text-destructive font-semibold">SOS SCAN</span> for immediate analysis or <span class="text-primary font-semibold">SURVIVAL ANALYSIS</span> for manual data collection.<br/>LAST TRANSMISSION: <span class="text-accent font-semibold">None. SYSTEM NOMINAL.</span>',
    timestamp: Date.now(),
  });

  useEffect(() => {
    setDataItems([getInitialHint()]);
  }, []);
  
  const addDataItem = useCallback((item: Omit<DataItem, 'id' | 'timestamp'>) => {
    setDataItems(prevItems => {
      const newItem: DataItem = {
        id: `data-${Date.now()}-${Math.random()}`,
        timestamp: Date.now(),
        ...item
      };
      
      const initialHintIndex = prevItems.findIndex(i => i.id.startsWith('hint-'));
      if (initialHintIndex !== -1) {
        const otherItems = [...prevItems];
        if (prevItems.length === 1) {
           return [newItem, prevItems[0]]
        }
         const hint = otherItems.splice(initialHintIndex, 1);
         return [newItem, ...otherItems, ...hint];
      }
      return [newItem, ...prevItems];
    });
  }, []);

  // Effect for rescue messages simulation
  useEffect(() => {
    const interval = setInterval(() => {
      if (activeFlow !== 'ready') return; // Don't show during active flows

      const messageContent = RESCUE_MESSAGES[Math.floor(Math.random() * RESCUE_MESSAGES.length)];
      const title = "INCOMING TRANSMISSION: GOOD NEWS!";
      
      // Add to feed
      const newItem: Omit<DataItem, 'id' | 'timestamp'> = {
        type: 'hint',
        content: `<span class="text-destructive font-semibold">INCOMING TRANSMISSION</span>: ${messageContent}`,
        name: 'Rescue Update'
      };
      addDataItem(newItem);

      // Show dialog
      setTransmission({ title, message: messageContent });

    }, 60000); // 60 seconds for testing, can be changed to 5-10 minutes

    return () => clearInterval(interval);
  }, [addDataItem, activeFlow]);
  
  const handleDeleteItem = useCallback((id: string) => {
    setDataItems(prevItems => prevItems.filter(item => item.id !== id));
  }, []);

  const handleFlowStart = (flow: 'sos' | 'analysis') => {
    setActiveFlow(flow);
    if (flow === 'analysis') {
      setIsFeedExpanded(false);
    }
  };
  
  const resetFlow = useCallback(() => {
    setActiveFlow('ready');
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
    
    if (activeFlow === 'ready' && !isFeedExpanded) {
       return (
          <CommandModule
            onSosClick={() => handleFlowStart('sos')}
            onAnalysisClick={() => handleFlowStart('analysis')}
            activeFlow={activeFlow}
            isFeedExpanded={isFeedExpanded}
          />
       )
    }

    if (activeFlow === 'analysis') {
      return (
        <AnalysisFlow
          dataItems={dataItems.filter(i => ['photo', 'video', 'text', 'voice', 'result'].includes(i.type))}
          addDataItem={addDataItem}
          deleteDataItem={handleDeleteItem}
          isOnline={isOnline}
          setLoading={setIsLoading}
          isLoading={isLoading}
        />
      );
    }

    return null;
  };


  return (
    <div className="flex flex-col h-svh bg-background font-body text-foreground/90 overflow-hidden">
      <StatusBar onReset={handleReset} isOnline={isOnline} setIsOnline={setIsOnline} />

      <main className="flex-1 flex flex-col overflow-hidden p-2 md:p-4 gap-2 md:gap-4">
        <IncomingTransmissionDialog 
            transmission={transmission}
            onClose={() => setTransmission(null)}
        />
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
            !isFeedExpanded || activeFlow === 'analysis' ? "flex-1" : "flex-shrink-0"
        )}>
           <div className={cn(
            "h-full flex flex-col overflow-y-auto",
            (activeFlow !== 'analysis' && !isFeedExpanded) && 'flex-grow',
            (activeFlow !== 'analysis' || isLoading) && 'justify-center'
          )}>
            {renderMainContent()}
          </div>
        </div>
          
        <div className={cn(
          "flex-shrink-0 pt-2",
          (activeFlow === 'ready' && !isFeedExpanded) && "hidden",
          isLoading && "hidden"
        )}>
          <CommandModule
            onSosClick={() => handleFlowStart('sos')}
            onAnalysisClick={() => handleFlowStart('analysis')}
            activeFlow={activeFlow}
            isFeedExpanded={isFeedExpanded}
          />
        </div>
      </main>
    </div>
  );
}
