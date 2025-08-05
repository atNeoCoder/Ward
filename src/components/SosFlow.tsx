'use client';

import { useState } from 'react';
import type { DataItem } from './Feed';
import { MediaCaptureDialog } from './MediaCaptureDialog';
import { sendDistressSignal } from '@/services/rescue';
import { AnalysisPipeline } from './AnalysisPipeline';
import { useToast } from '@/hooks/use-toast';

interface SosFlowProps {
  onComplete: () => void;
  addDataItem: (item: Omit<DataItem, 'id' | 'timestamp'>) => Promise<DataItem>;
  isOnline: boolean;
  onAnalysisComplete: (item: DataItem) => void;
}

export function SosFlow({ onComplete, addDataItem, isOnline, onAnalysisComplete }: SosFlowProps) {
  const { toast } = useToast();
  const [videoData, setVideoData] = useState<DataItem | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  const handleVideoCaptured = async (videoDataUri: string | null) => {
    if (!videoDataUri) {
      console.log('SOS flow cancelled by user.');
      onComplete(); // Close the flow if user cancels capture
      return;
    }

    try {
      // 1. Add video to the feed
      const videoItem = await addDataItem({
        type: 'video',
        content: videoDataUri,
        name: `SOS Scan Video - ${new Date().toLocaleString()}`,
      });
      setVideoData(videoItem);

      // 2. Send the distress signal in the background
      await sendDistressSignal({ videoDataUri });
      await addDataItem({
        type: 'hint',
        content: `<span class="text-destructive font-semibold">DISTRESS SIGNAL SENT</span>. Confirmation ID received. Starting emergency analysis...`,
        name: 'Distress Signal Confirmation'
      });

      // 3. Trigger the analysis pipeline
      setIsAnalyzing(true);

    } catch (error: any) {
      console.error('SOS Flow failed during signal sending:', error);
      toast({
        title: 'SOS Signal Failed',
        description: 'Could not send the distress signal. Please check connection.',
        variant: 'destructive',
      });
      onComplete(); // Abort flow on error
    }
  };

  // If we are analyzing, show the pipeline
  if (isAnalyzing && videoData) {
    return (
      <AnalysisPipeline
        collectedData={[videoData]} // Pass only the SOS video as data
        isOnline={isOnline}
        onComplete={(newItem) => {
          if (newItem) {
            onAnalysisComplete(newItem);
          } else {
            // If analysis fails, onComplete in pipeline will show a toast.
            // We just need to close the flow.
            onComplete();
          }
        }}
        addDataItem={addDataItem}
      />
    );
  }

  // Initially, show the video capture dialog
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
