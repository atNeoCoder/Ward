'use client';

import { cn } from '@/lib/utils';
import { SosFlow } from '@/components/SosFlow';
import { AnalysisFlow } from '@/components/AnalysisFlow';

interface FeedProps {
  activeFlow: 'sos' | 'analysis' | null;
}

export function Feed({ activeFlow }: FeedProps) {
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
        {activeFlow === 'sos' && <SosFlow />}
        {activeFlow === 'analysis' && <AnalysisFlow />}
      </div>
    </div>
  );
}
