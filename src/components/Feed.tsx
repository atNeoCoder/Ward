
'use client';

import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Info, ChevronsDown, ChevronsUp, BotMessageSquare, FileText, Video, Camera } from 'lucide-react';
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
  isExpanded: boolean;
  setIsExpanded: React.Dispatch<React.SetStateAction<boolean>>;
}

const renderIcon = (type: DataItem['type']) => {
    switch(type) {
        case 'photo': return <Camera className="h-4 w-4 flex-shrink-0 text-accent" />;
        case 'video': return <Video className="h-4 w-4 flex-shrink-0 text-accent" />;
        case 'text': return <FileText className="h-4 w-4 flex-shrink-0 text-accent" />;
        case 'voice': return <FileText className="h-4 w-4 flex-shrink-0 text-accent" />; // Assuming same icon for voice memo text
        case 'result': return <BotMessageSquare className="h-4 w-4 flex-shrink-0 text-primary" />;
        default: return <Info className="h-4 w-4 flex-shrink-0 text-primary/80" />;
    }
}

export function Feed({ activeFlow, dataItems, isExpanded, setIsExpanded }: FeedProps) {
  const feedRef = useRef<HTMLDivElement>(null);
  
  // A feed has content if there are any items that are NOT hints, or if there is more than one item total.
  const hasContent = dataItems.filter(item => item.type !== 'hint').length > 0 || dataItems.length > 1;

  const displayedItems = isExpanded ? dataItems : dataItems.slice(0, 1);

  // This is the compact view, always show it unless it's expanded
  if (!isExpanded) {
     return (
        <div className="w-full bg-black/20 hud-border rounded-lg flex flex-col">
             <div className="p-4">
                 {/* Always show the latest item, which might be a hint or a real entry */}
                 {dataItems.slice(0,1).map(item => (
                   <div key={item.id} className="flex items-start gap-2 text-primary/80">
                         {renderIcon(item.type)}
                         {item.type === 'hint' ? (
                            <p
                                className="text-sm font-mono flex-grow"
                                dangerouslySetInnerHTML={{ __html: item.content }}
                            />
                         ) : (
                            <p className="text-sm font-mono truncate flex-grow">
                                {item.name || `${item.type.charAt(0).toUpperCase() + item.type.slice(1)} Entry`}
                            </p>
                         )}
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

  // This is the expanded view
  return (
    <div
      className={cn(
        'w-full bg-black/20 hud-border rounded-lg flex flex-col transition-all duration-500 ease-in-out',
        'flex-grow min-h-0', // Always grow when expanded
      )}
    >
      <div
        ref={feedRef}
        className={cn(
          "w-full transition-all duration-500 ease-in-out overflow-y-auto min-h-0 p-2 md:p-4",
          'flex-grow' // Always grow when expanded
        )}
      >
        <div className={cn("animate-in fade-in space-y-4")}>
            {displayedItems.map(item => {
              if (item.type === 'hint') {
                return (
                   <div key={item.id} className="flex items-start gap-2 text-primary/80">
                     {renderIcon(item.type)}
                     <p
                       className="text-sm font-mono flex-grow"
                       dangerouslySetInnerHTML={{ __html: item.content }}
                     />
                   </div>
                )
              }
              return (
                 <div key={item.id} className="flex items-start gap-2 text-muted-foreground">
                     {renderIcon(item.type)}
                     <p className="text-sm font-mono truncate flex-grow">
                      {item.type === 'result' ? item.content : item.name || `${item.type.charAt(0).toUpperCase() + item.type.slice(1)} Entry`}
                     </p>
                </div>
              )
            })}
        </div>
      </div>
      
       {hasContent && (
         <div className="flex-shrink-0 border-t border-border/50 p-1 flex justify-center">
            <Button variant="ghost" size="sm" onClick={() => setIsExpanded(false)} className="text-muted-foreground w-full">
                <ChevronsUp className="mr-2" />
                Collapse Log
            </Button>
        </div>
       )}
    </div>
  );
}
