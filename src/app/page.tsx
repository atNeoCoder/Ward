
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
import { db } from '@/services/db';
import { SurvivalDashboard } from '@/components/SurvivalDashboard';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { ContentViewerDialog } from '@/components/ContentViewerDialog';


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
  const [activeFlow, setActiveFlow] = useState<'ready' | 'sos' | 'analysis' | 'report'>('ready');
  const [dataItems, setDataItems] = useState<DataItem[]>([]);
  const [isOnline, setIsOnline] = useState(true);
  const [geolocationStatus, setGeolocationStatus] = useState<'checking' | 'granted' | 'denied'>('checking');
  const [isFeedExpanded, setIsFeedExpanded] = useState(false);
  const [isLoading, setIsLoading] = useState(true); // Start with loading true
  const [transmission, setTransmission] = useState<{ title: string; message: string } | null>(null);
  const [viewingItem, setViewingItem] = useState<DataItem | null>(null);
  const [viewingContentItem, setViewingContentItem] = useState<DataItem | null>(null); // New state for content viewer
  const { toast } = useToast();


  const getInitialHint = (): DataItem => ({
    id: `hint-${Date.now()}`,
    type: 'hint',
    content: 'STATUS: <span class="text-accent font-semibold">Ready</span>. Press <span class="text-primary font-semibold">SURVIVAL ANALYSIS</span> for manual data collection or <span class="text-destructive font-semibold">SEND SOS SIGNAL</span> for immediate assistance.<br/>LAST TRANSMISSION: <span class="text-accent font-semibold">None. SYSTEM NOMINAL.</span>',
    timestamp: Date.now(),
  });

  // Load data from IndexedDB on initial component mount
  useEffect(() => {
    const loadData = async () => {
      try {
        const storedItems = await db.getAllItems();
        // Defensive check: Only initialize with a hint if both the DB and the state are empty.
        if (storedItems.length > 0) {
          setDataItems(storedItems);
        } else if (dataItems.length === 0) {
          // If no data in DB and no data in state, then it's a true first load.
          const initialHint = getInitialHint();
          await db.addItem(initialHint);
          setDataItems([initialHint]);
        }
        // If storedItems is empty but dataItems is not, we do nothing to prevent accidental wipes.
      } catch (error) {
        console.error("Failed to load data from DB:", error);
        toast({
          variant: 'destructive',
          title: 'Database Error',
          description: 'Could not load saved data. Some information might be missing.',
        });
        // Don't reset to initial hint on error, to preserve existing state if possible
      } finally {
        setIsLoading(false); // Stop loading after data is loaded or failed
      }
    };
    loadData();
  }, []); // <-- CRITICAL FIX: Dependency array changed to empty. Runs only once.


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
  
  const addDataItem = useCallback(async (item: Omit<DataItem, 'id' | 'timestamp'>) => {
    const newItem: DataItem = {
        id: `data-${Date.now()}-${Math.random()}`,
        timestamp: Date.now(),
        ...item
    };

    try {
      await db.addItem(newItem);
      // This is a new item, so it should always be at the top.
      // The feed component already expects data to be sorted, so we just prepend.
      setDataItems(prevItems => [newItem, ...prevItems]);
    } catch(error) {
      console.error("Failed to add item to DB:", error);
      toast({ variant: 'destructive', title: 'Save Failed', description: 'Could not save the new item.' });
    }
    
    return newItem; // Return the newly created item
  }, [toast]);


  const handleViewItem = useCallback((item: DataItem | null) => {
    if (!item) {
      setViewingItem(null);
      setViewingContentItem(null);
      return;
    }

    if (item.type === 'result') {
      setViewingItem(item);
      setViewingContentItem(null);
      setActiveFlow('report'); // Set activeFlow to report when viewing a result
    } else if (['photo', 'text', 'video', 'voice'].includes(item.type)) {
      setViewingContentItem(item);
      setViewingItem(null);
    } else {
      setViewingItem(null);
      setViewingContentItem(null);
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
      const newItem: Omit<DataItem, 'id', 'timestamp'> = {
        type: 'hint',
        content: `<span class="text-destructive font-semibold">${title}</span>: ${content}`,
        name: type === 'rescue' ? 'Rescue Update' : 'City Alert'
      };
      addDataItem(newItem);

      // Show dialog
      setTransmission({ title, message: content });

    }, 120000); // 2 minutes

    return () => clearInterval(interval);
  }, [addDataItem, activeFlow]);
  
  const handleDeleteItem = useCallback(async (id: string) => {
    try {
      await db.deleteItem(id);
      setDataItems(prevItems => prevItems.filter(item => item.id !== id));
    } catch(error) {
       console.error("Failed to delete item from DB:", error);
       toast({ variant: 'destructive', title: 'Delete Failed', description: 'Could not delete the item.' });
    }
  }, [toast]);

  const handleFlowStart = (flow: 'sos' | 'analysis') => {
    setActiveFlow(flow);
    if (flow === 'analysis') {
      setIsFeedExpanded(false);
    }
  };
  
  const resetFlow = useCallback(() => {
    setActiveFlow('ready');
  }, []);

  const handleReset = useCallback(async () => {
    try {
      await db.clearAllItems();
      const initialHint = getInitialHint();
      await db.addItem(initialHint);
      setDataItems([initialHint]);
      setActiveFlow('ready');
      setIsFeedExpanded(false);
    } catch(error) {
      console.error("Failed to reset DB:", error);
      toast({ variant: 'destructive', title: 'Reset Failed', description: 'Could not reset the application data.' });
    }
  }, [toast])
  
  const handleAnalysisComplete = useCallback((newItem: DataItem) => {
    setViewingItem(newItem);
    setActiveFlow('report');
  }, []);


  const renderMainContent = () => {
    if (geolocationStatus === 'checking' || isLoading) {
      return (
        <div className="w-full h-full flex flex-col items-center justify-center bg-black/50 rounded-lg hud-border border-primary/50 animate-in fade-in p-4">
           <div className="flex flex-col items-center justify-center h-full text-center text-primary">
             <Loader2 className="h-16 w-16 animate-spin text-glow-primary" />
             <p className="mt-4 font-headline text-2xl">{isLoading ? "LOADING DATA..." : "CHECKING GEOLOCATION..."}</p>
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

    if (activeFlow === 'sos') {
      return (
        <SosFlow
          onComplete={resetFlow}
          addDataItem={addDataItem}
          isOnline={isOnline}
          setLoading={setIsLoading}
          onAnalysisComplete={handleAnalysisComplete}
        />
      );
    }
    
    if (activeFlow === 'ready' && !isFeedExpanded) {
       return (
          <CommandModule
            onSosClick={() => handleFlowStart('sos')}
            onAnalysisClick={() => setActiveFlow('analysis')}
            activeFlow={activeFlow}
            isFeedExpanded={isFeedExpanded}
          />
       )
    }

    if (activeFlow === 'report') {
      return (
        <div className="h-full overflow-y-auto">
          {viewingItem?.type === 'result' && viewingItem.resultData && (
            <SurvivalDashboard report={viewingItem.resultData} />
          )}
        </div>
      );
    }

    if (activeFlow === 'analysis') {
      return (
        <AnalysisFlow
          allDataItems={dataItems}
          addDataItem={addDataItem}
          deleteDataItem={handleDeleteItem}
          isOnline={isOnline}
          setLoading={setIsLoading}
          onAnalysisComplete={handleAnalysisComplete}
          onCancel={resetFlow}
          onViewItem={handleViewItem}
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

        <ContentViewerDialog
          item={viewingContentItem}
          onClose={() => setViewingContentItem(null)}
        />
        <div className={cn(
          "transition-all duration-500",
          isFeedExpanded ? "flex-1 min-h-0" : "flex-shrink-0"
        )}>
          <Feed
            dataItems={dataItems}
            isExpanded={isFeedExpanded}
            setIsExpanded={setIsFeedExpanded}
            onViewItem={handleViewItem}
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
          (isLoading || geolocationStatus !== 'granted') && "hidden"
        )}>
          <CommandModule
            onSosClick={() => handleFlowStart('sos')}
            onAnalysisClick={() => setActiveFlow('analysis')}
            onCancel={resetFlow}
            activeFlow={activeFlow}
            isFeedExpanded={isFeedExpanded}
          />
        </div>
      </main>
    </div>
  );
}
