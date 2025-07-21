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
  const hasContent = dataItems.length > 0 && !(dataItems.length === 1 && hints.length === 1);

  const scrollToTop = () => {
    feedRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const displayedItems = isExpanded ? dataItems : dataItems.slice(0, 1);

  return (
    <div
      className={cn(
        'w-full bg-black/20 hud-border rounded-lg flex flex-col transition-all duration-500 ease-in-out',
        isExpanded ? 'flex-grow' : 'flex-shrink-0',
      )}
    >
      <div
        ref={feedRef}
        className={cn(
          "w-full transition-all duration-500 ease-in-out overflow-y-auto",
           isExpanded ? 'flex-grow' : 'flex-shrink-0'
        )}
      >
        <div className="container mx-auto max-w-4xl w-full p-2 md:p-4">
          {activeFlow === 'sos' && <SosFlow addDataItem={addDataItem} isOnline={isOnline} onComplete={onFlowComplete} />}
          {activeFlow === 'analysis' && <AnalysisFlow dataItems={dataItems} setDataItems={setDataItems} isOnline={isOnline} addDataItem={addDataItem} scrollToTop={scrollToTop} />}
          {activeFlow === 'ready' && (
            <div className={cn("animate-in fade-in space-y-4", !isExpanded && "max-h-24 overflow-hidden")}>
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
                  // We can add more specific item renders here if needed for the collapsed view.
                  // For now, let's just show a generic entry.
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
      
       {hasContent && (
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
