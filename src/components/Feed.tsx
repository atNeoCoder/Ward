
'use client';

import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Info, ChevronsDown, ChevronsUp, BotMessageSquare, FileText, Video, Camera, Mic, Eye } from 'lucide-react';
import { ScrollArea } from './ui/scroll-area';

export type DataItem = {
  id: string;
  type: 'photo' | 'voice' | 'text' | 'video' | 'hint' | 'result';
  content: string; // data URI for photo/video/voice, text for text
  timestamp: number;
  name?: string;
  resultData?: any; // To store structured result data
};

interface FeedProps {
  dataItems: DataItem[];
  isExpanded: boolean;
  setIsExpanded: React.Dispatch<React.SetStateAction<boolean>>;
  onViewItem: (item: DataItem) => void;
}

const renderIcon = (type: DataItem['type']) => {
    switch(type) {
        case 'photo': return <Camera className="h-4 w-4 flex-shrink-0 text-accent" />;
        case 'video': return <Video className="h-4 w-4 flex-shrink-0 text-accent" />;
        case 'text': return <FileText className="h-4 w-4 flex-shrink-0 text-accent" />;
        case 'voice': return <Mic className="h-4 w-4 flex-shrink-0 text-accent" />;
        case 'result': return <BotMessageSquare className="h-4 w-4 flex-shrink-0 text-primary" />;
        default: return <Info className="h-4 w-4 flex-shrink-0 text-primary/80" />;
    }
}

const formatDate = (timestamp: number) => {
    return new Date(timestamp).toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: false
    });
}


export function Feed({ dataItems, isExpanded, setIsExpanded, onViewItem }: FeedProps) {
  const hasContent = dataItems.length > 0;
  const hasMoreThanOneItem = dataItems.length > 1;

  // This is the compact view
  if (!isExpanded) {
     const latestItem = dataItems[0];
     return (
        <div className="w-full bg-black/20 hud-border rounded-lg flex flex-col min-h-[96px]">
             <div className="p-4 flex-1">
                 {latestItem && (
                   <div key={latestItem.id} className="flex items-center gap-3 text-primary/80 bg-primary/10 border-l-2 border-primary pl-3 pr-2 py-2 rounded-r-md">
                         {renderIcon(latestItem.type)}
                         <div className="flex-grow min-w-0">
                            {latestItem.type === 'hint' ? (
                                <p
                                    className="text-sm font-mono truncate"
                                    dangerouslySetInnerHTML={{ __html: latestItem.content.replace(/<br\/>/g, ' ') }}
                                />
                            ) : (
                                <p className="text-sm font-mono truncate">
                                    {latestItem.name || `${latestItem.type.charAt(0).toUpperCase() + latestItem.type.slice(1)} Entry`}
                                </p>
                            )}
                         </div>
                          <span className="text-xs font-mono text-primary/60 flex-shrink-0 ml-auto self-center whitespace-nowrap">
                             {formatDate(latestItem.timestamp)}
                         </span>
                       </div>
                )}
            </div>
            {hasContent && (
             <div className="flex-shrink-0 border-t border-border/50 p-1 flex justify-center items-center">
                <Button variant="ghost" size="sm" onClick={() => setIsExpanded(true)} className="text-muted-foreground w-full">
                    <ChevronsDown className="mr-2" />
                    Expand Log
                    {hasMoreThanOneItem && (
                        <span className="ml-2 bg-accent/20 text-accent text-xs font-bold px-2 py-0.5 rounded-full">
                           {dataItems.length - 1} MORE
                        </span>
                    )}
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
        'h-full' // Ensure the component takes full height of its container
      )}
    >
      <ScrollArea
        className={cn(
          "flex-grow min-h-0" // This makes the content area grow and allows scrolling
        )}
      >
        <div className={cn("animate-in fade-in space-y-2 p-2 md:p-4")}>
            {dataItems.map((item, index) => {
                const isLatest = index === 0;
                const baseItemClass = "flex items-start gap-3 text-sm p-2 rounded-md transition-colors duration-300";
                const latestItemClass = "bg-primary/10 text-glow-primary border-l-2 border-primary";
                const oldItemClass = "text-muted-foreground";

              if (item.type === 'hint') {
                return (
                   <div key={item.id} className={cn(baseItemClass, isLatest ? 'bg-primary/5 text-primary/80 border-l-2 border-primary/50' : 'text-primary/80')}>
                     {renderIcon(item.type)}
                     <p
                       className="font-mono flex-grow"
                       dangerouslySetInnerHTML={{ __html: item.content }}
                     />
                     <span className="text-xs font-mono text-primary/60 flex-shrink-0 ml-auto">
                        {formatDate(item.timestamp)}
                     </span>
                   </div>
                )
              }
              return (
                 <div key={item.id} className={cn(baseItemClass, isLatest ? latestItemClass : oldItemClass)}>
                     {renderIcon(item.type)}
                     <div className="font-mono truncate flex-grow">
                      <p>{item.type === 'result' ? item.name || "Analysis Complete" : item.name || `${item.type.charAt(0).toUpperCase() + item.type.slice(1)} Entry`}</p>
                      {item.type === 'result' && (
                        <Button 
                            variant="link" 
                            size="sm" 
                            className="p-0 h-auto text-xs text-accent"
                            onClick={() => onViewItem(item)}
                        >
                            <Eye className="mr-1 h-3 w-3" /> View Dashboard
                        </Button>
                      )}
                     </div>
                     <span className="text-xs font-mono flex-shrink-0 ml-auto">
                        {formatDate(item.timestamp)}
                     </span>
                </div>
              )
            })}
        </div>
      </ScrollArea>
      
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
