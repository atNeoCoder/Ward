'use client';

import { cn } from '@/lib/utils';
import { SosFlow } from '@/components/SosFlow';
import { AnalysisFlow } from '@/components/AnalysisFlow';
import { Button } from '@/components/ui/button';
import { Info, ChevronsDown, ChevronsUp } from 'lucide-react';
import { useRef } from 'react';

export type DataItem = {
  id: string;
  type: 'photo' | 'voice' | 'text' | 'video' | 'hint' | 'result';
  content: string; // data URI for photo/video, text for text/voice
  name?: string;
  resultData?: any; // To store structured result data
};

interface FeedProps {
  activeFlow: 'ready' | 'sos' | 'analysis';
  dataItems: DataItem[];
  setDataItems: React.Dispatch<React.SetStateAction<DataItem[]>>;
  addDataItem: (item: Omit<DataItem, 'id'>) => void;
  isOnline: boolean;
  onFlowComplete: () => void;
  isExpanded: boolean;
  setIsExpanded: React.Dispatch<React.SetStateAction<boolean>>;
}

export function Feed({ activeFlow, dataItems, setDataItems, addDataItem, isOnline, onFlowComplete, isExpanded, setIsExpanded }: FeedProps) {
  const feedRef = useRef<HTMLDivElement>(null);
  
  const hints = dataItems.filter(item => item.type === 'hint');
  // A feed has content if there are any items that are NOT hints, or if there is more than one item total.
  const hasContent = dataItems.filter(item => item.type !== 'hint').length > 0 || dataItems.length > 1;

  const scrollToTop = () => {
    feedRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const displayedItems = isExpanded ? dataItems : dataItems.slice(0, 1);

  // When not expanded and not in a flow, we show nothing to prevent layout shifts.
  if (!isExpanded && activeFlow === 'ready') {
     return (
        <div className="w-full bg-black/20 hud-border rounded-lg flex flex-col">
             <div className="p-4">
                 {dataItems.filter(item => item.type === 'hint').slice(0,1).map(item => (
                   <div key={item.id} className="flex items-start gap-2 text-primary/80">
                         <Info className="h-4 w-4 flex-shrink-0 mt-1" />
                         <p
                           className="text-sm font-mono"
                           dangerouslySetInnerHTML={{ __html: item.content }}
                         />
                       </div>
                ))}
            </div>
            {hasContent && (
             <div className="flex-shrink-0 border-t border-border/50 p-1 flex justify-center">
                <Button variant="ghost" size="sm" onClick={() => setIsExpanded(true)} className="text-muted-foreground w-full">
                    <ChevronsDown className="mr-2" />
                    Expand Log
                </Button>
            </div>
           )}
        </div>
     )
  }

  return (
    <div
      className={cn(
        'w-full bg-black/20 hud-border rounded-lg flex flex-col transition-all duration-500 ease-in-out',
        // If expanded or a flow is active, it should grow
        isExpanded || activeFlow !== 'ready' ? 'flex-grow min-h-0' : 'flex-shrink-0',
      )}
    >
      <div
        ref={feedRef}
        className={cn(
          "w-full transition-all duration-500 ease-in-out overflow-y-auto min-h-0",
          isExpanded || activeFlow !== 'ready' ? 'flex-grow' : 'flex-shrink-0'
        )}
      >
        <div className="container mx-auto max-w-4xl w-full p-2 md:p-4">
          {activeFlow === 'sos' && <SosFlow addDataItem={addDataItem} isOnline={isOnline} onComplete={onFlowComplete} />}
          {activeFlow === 'analysis' && <AnalysisFlow dataItems={dataItems} setDataItems={setDataItems} isOnline={isOnline} addDataItem={addDataItem} scrollToTop={scrollToTop} />}
          
          {/* Always render the content if expanded */}
          {(isExpanded || activeFlow === 'ready') && (
            <div className={cn("animate-in fade-in space-y-4")}>
                {displayedItems.map(item => {
                  if (item.type === 'hint') {
                    return (
                       <div key={item.id} className="flex items-start gap-2 text-primary/80">
                         <Info className="h-4 w-4 flex-shrink-0 mt-1" />
                         <p
                           className="text-sm font-mono"
                           dangerouslySetInnerHTML={{ __html: item.content }}
                         />
                       </div>
                    )
                  }
                  if (item.type === 'result') {
                      return (
                          <div key={item.id} className="text-sm font-mono text-muted-foreground truncate">
                              <Info className="h-4 w-4 flex-shrink-0 mt-1 inline-block mr-2" />
                              {item.content}
                          </div>
                      )
                  }
                  return (
                     <div key={item.id} className="flex items-start gap-2 text-muted-foreground">
                         <Info className="h-4 w-4 flex-shrink-0 mt-1" />
                         <p className="text-sm font-mono truncate">
                          {item.name || `${item.type.charAt(0).toUpperCase() + item.type.slice(1)} Entry`}
                         </p>
                    </div>
                  )
                })}
            </div>
          )}
        </div>
      </div>
      
       {hasContent && (isExpanded || activeFlow !== 'ready') && (
         <div className="flex-shrink-0 border-t border-border/50 p-1 flex justify-center">
            <Button variant="ghost" size="sm" onClick={() => setIsExpanded(!isExpanded)} className="text-muted-foreground w-full">
                {isExpanded ? <ChevronsUp className="mr-2" /> : <ChevronsDown className="mr-2" />}
                {isExpanded ? 'Collapse Log' : 'Expand Log'}
            </Button>
        </div>
       )}
    </div>
  );
}
