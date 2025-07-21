'use client';

import { cn } from '@/lib/utils';
import { SosFlow } from '@/components/SosFlow';
import { AnalysisFlow } from '@/components/AnalysisFlow';

export type DataItem = {
  id: string;
  type: 'photo' | 'voice' | 'text' | 'video';
  content: string;
  name?: string;
};

interface FeedProps {
  activeFlow: 'sos' | 'analysis' | null;
  dataItems: DataItem[];
  setDataItems: React.Dispatch<React.SetStateAction<DataItem[]>>;
  onSosComplete: () => void;
  addSosData: (item: DataItem) => void;
  isOnline: boolean;
}

export function Feed({ activeFlow, dataItems, setDataItems, onSosComplete, addSosData, isOnline }: FeedProps) {
  return (
    <div
      className={cn(
        'flex-grow w-full transition-all duration-500 ease-in-out overflow-y-auto',
        activeFlow
          ? 'opacity-100'
          : 'opacity-0 invisible h-0'
      )}
    >
      <div className="container mx-auto max-w-4xl h-full p-2 md:p-4">
        {activeFlow === 'sos' && <SosFlow onComplete={onSosComplete} addSosData={addSosData} isOnline={isOnline} />}
        {activeFlow === 'analysis' && <AnalysisFlow dataItems={dataItems} setDataItems={setDataItems} isOnline={isOnline} />}
      </div>
    </div>
  );
}
