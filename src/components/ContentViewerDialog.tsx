'use client';

import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { DataItem } from '@/components/Feed'; // Assuming DataItem is defined here
import Image from 'next/image';

interface ContentViewerDialogProps {
  item: DataItem | null;
  onClose: () => void;
}

export function ContentViewerDialog({ item, onClose }: ContentViewerDialogProps) {
  if (!item) {
    return null;
  }

  const renderContent = () => {
    switch (item.type) {
      case 'photo':
        return <img src={item.content} alt={item.name || 'Photo'} className="max-w-full max-h-[80vh] object-contain mx-auto" />;
      case 'text':
        return (
          <div className="whitespace-pre-wrap p-4 bg-input rounded-md max-h-[80vh] overflow-y-auto">
            <p>{item.content}</p>
          </div>
        );
      case 'video':
        return (
          <video controls src={item.content} className="max-w-full max-h-[80vh] object-contain mx-auto">
            Your browser does not support the video tag.
          </video>
        );
      case 'voice':
        return (
          <audio controls src={item.content} className="w-full">
            Your browser does not support the audio element.
          </audio>
        );
      default:
        return <p>Unsupported content type.</p>;
    }
  };

  return (
    <Dialog open={!!item} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[800px] p-0">
        <DialogHeader className="p-4 pb-0">
          <DialogTitle>{item.name || `${item.type.charAt(0).toUpperCase() + item.type.slice(1)} Content`}</DialogTitle>
        </DialogHeader>
        <div className="p-4">
          {renderContent()}
        </div>
      </DialogContent>
    </Dialog>
  );
}
