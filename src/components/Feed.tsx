'use client';

import { cn } from '@/lib/utils';
import { SosFlow } from '@/components/SosFlow';
import { AnalysisFlow } from '@/components/AnalysisFlow';
import { Info } from 'lucide-react';

export type DataItem = {
  id: string;
  type: 'photo' | 'voice' | 'text' | 'video' | 'hint' | 'result';
  content: string;
  name?: string;
  resultData?: any; // To store structured result data
};

interface FeedProps {
  activeFlow: 'ready' | 'sos' | 'analysis';
  dataItems: DataItem[];
  setDataItems: React.Dispatch<React.SetStateAction<DataItem[]>>;
  onSosComplete: () => void;
  addDataItem: (item: DataItem) => void;
  isOnline: boolean;
}

export function Feed({ activeFlow, dataItems, setDataItems, onSosComplete, addDataItem, isOnline }: FeedProps) {
  const isActionActive = activeFlow !== 'ready';

  return (
    <div
      className={cn(
        'w-full transition-all duration-500 ease-in-out overflow-y-auto hud-border rounded-lg',
        isActionActive
          ? 'flex-grow bg-black/20' // Grow to fill space when action is active
          : 'h-24 flex-shrink-0 bg-transparent', // Smaller fixed height on ready screen
        !dataItems.length && !isActionActive ? 'hidden' : 'flex' // Hide on ready if empty
      )}
    >
      <div className="container mx-auto max-w-4xl h-full p-2 md:p-4 w-full">
        {activeFlow === 'sos' && <SosFlow onComplete={onSosComplete} addDataItem={addDataItem} isOnline={isOnline} />}
        {activeFlow === 'analysis' && <AnalysisFlow dataItems={dataItems} setDataItems={setDataItems} isOnline={isOnline} addDataItem={addDataItem} />}
        {activeFlow === 'ready' && (
           <div className="flex flex-col justify-end h-full animate-in fade-in">
              {dataItems.filter(item => item.type === 'hint').map(item => (
                <div key={item.id} className="flex items-center gap-2 text-primary/80">
                  <Info className="h-4 w-4 flex-shrink-0" />
                  <p className="text-sm font-mono">{item.content}</p>
                </div>
              ))}
           </div>
        )}
      </div>
    </div>
  );
}
