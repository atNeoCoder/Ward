'use client';

import { cn } from '@/lib/utils';
import { SosFlow } from '@/components/SosFlow';
import { AnalysisFlow } from '@/components/AnalysisFlow';
import { Info } from 'lucide-react';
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
  onSosComplete: () => void;
}

export function Feed({ activeFlow, dataItems, setDataItems, addDataItem, isOnline, onSosComplete }: FeedProps) {
  const isActionActive = activeFlow !== 'ready';
  const hints = dataItems.filter(item => item.type === 'hint');
  const feedRef = useRef<HTMLDivElement>(null);

  const scrollToTop = () => {
    feedRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
  };


  return (
    <div
      ref={feedRef}
      className={cn(
        'w-full transition-all duration-500 ease-in-out',
        isActionActive
          ? 'flex-grow bg-black/20 overflow-y-auto hud-border rounded-lg'
          : 'flex-shrink-0 p-2 hud-border rounded-lg', 
        !isActionActive && hints.length === 0 ? 'hidden' : ''
      )}
    >
      <div className="container mx-auto max-w-4xl w-full p-2 md:p-4">
        {activeFlow === 'sos' && <SosFlow addDataItem={addDataItem} isOnline={isOnline} onComplete={onSosComplete} />}
        {activeFlow === 'analysis' && <AnalysisFlow dataItems={dataItems} setDataItems={setDataItems} isOnline={isOnline} addDataItem={addDataItem} scrollToTop={scrollToTop}/>}
        {activeFlow === 'ready' && (
           <div className="animate-in fade-in">
              {hints.map(item => (
                <div key={item.id} className="flex items-start gap-2 text-primary/80">
                  <Info className="h-4 w-4 flex-shrink-0 mt-1" />
                  <p 
                    className="text-sm font-mono"
                    dangerouslySetInnerHTML={{ __html: item.content }}
                  />
                </div>
              ))}
           </div>
        )}
      </div>
    </div>
  );
}
