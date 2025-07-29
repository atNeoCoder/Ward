
'use client';

import { useState, useEffect, useCallback } from 'react';
import { CommandModule } from '@/components/CommandModule';
import { Feed, DataItem } from '@/components/Feed';
import { StatusBar } from '@/components/StatusBar';
import { SosFlow } from '@/components/SosFlow';
import { AnalysisFlow } from '@/components/AnalysisFlow';
import { cn } from '@/lib/utils';
import { Loader2, LocateOff } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { IncomingTransmissionDialog } from '@/components/IncomingTransmissionDialog';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import Image from 'next/image';
import { ScrollArea } from '@/components/ui/scroll-area';
import type { SurvivalReportOutput } from '@/ai/schemas';
import { Alert, AlertTitle as AlertTitleUi, AlertDescription as AlertDesc } from '@/components/ui/alert';
import { AlertTriangle } from 'lucide-react';


const RESCUE_MESSAGES = [
  { type: 'rescue', content: 'Signal received. Dispatching assessment drone. Stand by.' },
  { type: 'rescue', content: 'Rescue team en route. Estimated arrival: 4 hours. Conserve resources.' },
  { type: 'rescue', content: 'Drone overhead. Visual confirmation established. Moving to extraction phase.' },
  { type: 'rescue', content: 'Extraction point designated: 2km North of your position. Proceed with caution.' },
];

const CITY_ALERT_MESSAGES = [
    { type: 'alert', content: 'Weather Alert: Severe thunderstorm warning issued for your area. Seek shelter immediately.' },
    { type: 'alert', content: 'Evacuation Order: A mandatory evacuation has been ordered for your sector. Proceed to designated shelter zones.' },
    { type: 'alert', content: 'Air Quality Warning: Hazardous airborne particles detected. Wear filtration masks if available and stay indoors.' },
    { type: 'alert', content: 'Infrastructure Update: Main bridge to the south has collapsed. All routes redirected through sector Gamma.' },
    { type: 'alert', content: 'All-Clear: The previous air quality warning has been lifted. It is now safe to be outdoors.' },
    { type: 'alert', content: 'Flood Warning: Flash flooding is imminent. Move to higher ground immediately.' },
];

const ALL_MESSAGES = [...RESCUE_MESSAGES, ...CITY_ALERT_MESSAGES];


export default function Home() {
  const [activeFlow, setActiveFlow] = useState<'ready' | 'sos' | 'analysis'>('ready');
  const [dataItems, setDataItems] = useState<DataItem[]>([]);
  const [isOnline, setIsOnline] = useState(true);
  const [geolocationStatus, setGeolocationStatus] = useState<'checking' | 'granted' | 'denied'>('checking');
  const [isFeedExpanded, setIsFeedExpanded] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [transmission, setTransmission] = useState<{ title: string; message: string } | null>(null);
  const [viewingItem, setViewingItem] = useState<DataItem | null>(null);
  const { toast } = useToast();


  const getInitialHint = (): DataItem => ({
    id: `hint-${Date.now()}`,
    type: 'hint',
    content: 'STATUS: <span class="text-accent font-semibold">Ready</span>. Press <span class="text-primary font-semibold">SURVIVAL ANALYSIS</span> for manual data collection or <span class="text-destructive font-semibold">SEND SOS SIGNAL</span> for immediate assistance.<br/>LAST TRANSMISSION: <span class="text-accent font-semibold">None. SYSTEM NOMINAL.</span>',
    timestamp: Date.now(),
  });

  useEffect(() => {
    setDataItems([getInitialHint()]);
  }, []);

  useEffect(() => {
    navigator.geolocation.getCurrentPosition(
      () => setGeolocationStatus('granted'),
      (error) => {
        console.error('Geolocation error:', error);
        setGeolocationStatus('denied');
        toast({
            variant: 'destructive',
            title: 'Geolocation Required',
            description: 'This application requires location access to function. Please enable it in your browser settings.',
            duration: Infinity
        })
      }
    );
  }, [toast]);
  
  const addDataItem = useCallback((item: Omit<DataItem, 'id' | 'timestamp'>) => {
    const newItem: DataItem = {
        id: `data-${Date.now()}-${Math.random()}`,
        timestamp: Date.now(),
        ...item
    };

    setDataItems(prevItems => {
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

    return newItem; // Return the newly created item
  }, []);

  const handleViewItem = useCallback((item: DataItem | null) => {
    if (item && ['photo', 'video', 'text', 'voice', 'result'].includes(item.type)) {
      setViewingItem(item);
    } else {
      setViewingItem(null);
    }
  }, []);

  // Effect for rescue messages simulation
  useEffect(() => {
    const interval = setInterval(() => {
      if (activeFlow !== 'ready') return; // Don't show during active flows

      const { type, content } = ALL_MESSAGES[Math.floor(Math.random() * ALL_MESSAGES.length)];
      
      const title = type === 'rescue' 
        ? "INCOMING TRANSMISSION: RESCUE UPDATE" 
        : "CITY-WIDE ALERT: URGENT";
      
      // Add to feed
      const newItem: Omit<DataItem, 'id' | 'timestamp'> = {
        type: 'hint',
        content: `<span class="text-destructive font-semibold">${title}</span>: ${content}`,
        name: type === 'rescue' ? 'Rescue Update' : 'City Alert'
      };
      addDataItem(newItem);

      // Show dialog
      setTransmission({ title, message: content });

    }, 180000); // 180 seconds (3 minutes)

    return () => clearInterval(interval);
  }, [addDataItem, activeFlow]);
  
  const handleDeleteItem = useCallback((id: string) => {
    setDataItems(prevItems => prevItems.filter(item => item.id !== id));
  }, []);

  const handleFlowStart = (flow: 'sos' | 'analysis') => {
    setActiveFlow(flow);
    setIsFeedExpanded(false);
  };
  
  const resetFlow = useCallback(() => {
    setActiveFlow('ready');
  }, []);

  const handleReset = useCallback(() => {
    setDataItems([getInitialHint()]);
    setActiveFlow('ready');
    setIsFeedExpanded(false);
  }, [])

  const renderResultViewerContent = (item: DataItem) => {
    const result = item.resultData as SurvivalReportOutput;
    return (
        <ScrollArea className="h-full max-h-[70vh] p-4 bg-input rounded-md">
            <div className="space-y-6 text-foreground/90">
                {result.distressSignalBroadcasted && (
                    <Alert variant="destructive" className="border-destructive/80 bg-destructive/10">
                        <AlertTriangle className="h-5 w-5" />
                        <AlertTitleUi className="font-headline text-lg text-destructive text-glow-destructive">Local Distress Beacon Status</AlertTitleUi>
                        <AlertDesc className="text-destructive/80">
                            {result.distressSignalBroadcasted}
                        </AlertDesc>
                    </Alert>
                )}
                <div>
                    <h3 className="font-headline text-xl text-accent text-glow-accent mb-2">Resource Forecasts</h3>
                    <p className="whitespace-pre-wrap">{result.resourceForecasts}</p>
                </div>
                <div>
                    <h3 className="font-headline text-xl text-accent text-glow-accent mb-2">Environmental Risk Assessments</h3>
                    <p className="whitespace-pre-wrap">{result.environmentalRiskAssessments}</p>
                </div>
                <div>
                    <h3 className="font-headline text-xl text-accent text-glow-accent mb-2">Survival Recommendations</h3>
                    <p className="whitespace-pre-wrap">{result.survivalRecommendations}</p>
                </div>
            </div>
        </ScrollArea>
    )
  }

  const renderMainContent = () => {
    if (geolocationStatus === 'checking') {
      return (
        <div className="w-full h-full flex flex-col items-center justify-center bg-black/50 rounded-lg hud-border border-primary/50 animate-in fade-in p-4">
           <div className="flex flex-col items-center justify-center h-full text-center text-primary">
             <Loader2 className="h-16 w-16 animate-spin text-glow-primary" />
             <p className="mt-4 font-headline text-2xl">CHECKING GEOLOCATION...</p>
           </div>
         </div>
      )
    }

     if (geolocationStatus === 'denied') {
      return (
        <div className="w-full h-full flex flex-col items-center justify-center bg-black/50 rounded-lg hud-border border-destructive/50 animate-in fade-in p-4">
           <div className="flex flex-col items-center justify-center h-full text-center text-destructive">
             <LocateOff className="h-16 w-16 text-glow-destructive" />
             <p className="mt-4 font-headline text-2xl">GEOLOCATION DENIED</p>
             <p className="text-destructive/80">This application cannot function without location access. Please enable it in your browser settings and refresh the page.</p>
           </div>
         </div>
      )
    }

    if (isLoading) {
      return (
         <div className="w-full h-full flex flex-col items-center justify-center bg-black/50 rounded-lg hud-border border-primary/50 animate-in fade-in p-4">
           <div className="flex flex-col items-center justify-center h-full text-center text-primary">
             <Loader2 className="h-16 w-16 animate-spin text-glow-primary" />
             <p className="mt-4 font-headline text-2xl">ANALYZING DATA...</p>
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
          onAnalysisComplete={handleViewItem}
        />
      );
    }
    
    if (activeFlow === 'ready' && !isFeedExpanded) {
       return (
          <CommandModule
            onSosClick={() => handleFlowStart('sos')}
            onAnalysisClick={() => handleFlowStart('analysis')}
            onCancelClick={resetFlow}
            activeFlow={activeFlow}
            isFeedExpanded={isFeedExpanded}
          />
       )
    }

    if (activeFlow === 'analysis') {
      return (
        <AnalysisFlow
          dataItems={dataItems.filter(i => ['photo', 'video', 'text', 'voice'].includes(i.type))}
          addDataItem={addDataItem}
          deleteDataItem={handleDeleteItem}
          isOnline={isOnline}
          setLoading={setIsLoading}
          isLoading={isLoading}
          onViewItem={handleViewItem}
          onCancel={resetFlow}
        />
      );
    }

    return null;
  };


  return (
    <div className="flex flex-col h-svh bg-background font-body text-foreground/90 overflow-hidden">
      <StatusBar onReset={handleReset} isOnline={isOnline} setIsOnline={setIsOnline} geolocationStatus={geolocationStatus} />

      <main className="flex-1 flex flex-col overflow-hidden p-2 md:p-4 gap-2 md:gap-4">
        <IncomingTransmissionDialog 
            transmission={transmission}
            onClose={() => setTransmission(null)}
        />
        <Dialog open={!!viewingItem} onOpenChange={(isOpen) => !isOpen && handleViewItem(null)}>
          <DialogContent className="max-w-4xl w-full h-[90vh] flex flex-col hud-border">
            <DialogHeader>
              <DialogTitle className="font-headline text-2xl text-primary text-glow-primary">{viewingItem?.name || 'Artifact Viewer'}</DialogTitle>
               {viewingItem?.type === 'result' && <DialogDescription>This is a generated survival report.</DialogDescription>}
            </DialogHeader>
            <div className="mt-4 flex-1 min-h-0">
              {viewingItem?.type === 'photo' && viewingItem.content && (
                <Image src={viewingItem.content} alt={viewingItem.name || 'Photo'} width={1920} height={1080} className="rounded-md w-full h-full object-contain" />
              )}
              {viewingItem?.type === 'video' && viewingItem.content && (
                <video src={viewingItem.content} controls autoPlay className="w-full h-full rounded-md" />
              )}
              {viewingItem?.type === 'voice' && viewingItem.content && (
                  <audio src={viewingItem.content} controls autoPlay className="w-full" />
              )}
               {viewingItem?.type === 'text' && viewingItem.content && (
                <ScrollArea className="h-full p-4 bg-input rounded-md">
                   <p className="text-foreground/90 whitespace-pre-wrap">{viewingItem.content}</p>
                </ScrollArea>
              )}
               {viewingItem?.type === 'result' && viewingItem && renderResultViewerContent(viewingItem)}
            </div>
          </DialogContent>
        </Dialog>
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
            !isFeedExpanded ? "flex-1" : "h-0",
            activeFlow === 'analysis' && "flex-1"
        )}>
           <div className={cn(
            "h-full flex flex-col overflow-y-auto",
            (activeFlow !== 'analysis' && !isFeedExpanded) && 'flex-grow',
            (activeFlow !== 'analysis' || isLoading || geolocationStatus !== 'granted') && 'justify-center'
          )}>
            {renderMainContent()}
          </div>
        </div>
          
        <div className={cn(
          "flex-shrink-0 pt-2",
          (activeFlow === 'ready' && !isFeedExpanded) && "hidden",
          isLoading && "hidden",
          geolocationStatus !== 'granted' && "hidden"
        )}>
          <CommandModule
            onSosClick={() => handleFlowStart('sos')}
            onAnalysisClick={() => handleFlowStart('analysis')}
            onCancelClick={resetFlow}
            activeFlow={activeFlow}
            isFeedExpanded={isFeedExpanded}
          />
        </div>
      </main>
    </div>
  );
}
