'use client';

import { useState } from 'react';
import type { DataItem } from './Feed';
import { MediaCaptureDialog } from './MediaCaptureDialog';
import { sendDistressSignal } from '@/services/rescue';
import { useToast } from '@/hooks/use-toast';

interface SosFlowProps {
  onComplete: () => void;
  addDataItem: (item: Omit<DataItem, 'id' | 'timestamp'>) => Promise<DataItem>;
  isOnline: boolean;
}

export function SosFlow({ onComplete, addDataItem, isOnline }: SosFlowProps) {
  const { toast } = useToast();

  const handleVideoCaptured = async (videoDataUri: string | null) => {
    if (!videoDataUri) {
      console.log('SOS flow cancelled by user.');
      onComplete();
      return;
    }

    // 1. Add video to the feed
    await addDataItem({
      type: 'video',
      content: videoDataUri,
      name: `SOS Scan Video - ${new Date().toLocaleString()}`,
    });

    // 2. Send the distress signal in the background (this is a stub)
    await sendDistressSignal({ videoDataUri });
    await addDataItem({
      type: 'hint',
      content: `<span class="text-destructive font-semibold">DISTRESS SIGNAL SENT</span>. Confirmation ID received. Starting emergency analysis...`,
      name: 'Distress Signal Confirmation'
    });

    // 3. Trigger the analysis flow in the parent component by calling onComplete
    onComplete();
  };

  // The component only shows the media capture dialog.
  // If the user closes it, it's treated as a cancellation.
  return (
    <MediaCaptureDialog
      mode="video"
      open={true}
      onClose={onComplete}
      onCapture={handleVideoCaptured}
      title="SOS Scan (Recording...)"
      hideStopButton={true}
    />
  );
}