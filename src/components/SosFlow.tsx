
'use client';

import { useState, useEffect, useCallback } from 'react';
import type { SurvivalReportOutput } from '@/ai/flows/generate-survival-report';
import { generateSurvivalReport } from '@/ai/flows/generate-survival-report';
import { useToast } from '@/hooks/use-toast';
import { Loader2 } from 'lucide-react';
import type { DataItem } from './Feed';
import { MediaCaptureDialog } from './MediaCaptureDialog';

interface SosFlowProps {
  onComplete: () => void;
  addDataItem: (item: Omit<DataItem, 'id'>) => void;
  isOnline: boolean;
}

export function SosFlow({ onComplete, addDataItem, isOnline }: SosFlowProps) {
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();

  const handleVideoCaptured = async (videoDataUri: string | null) => {
    if (!videoDataUri) {
      onComplete(); // User cancelled or timed out
      return;
    }

    setIsLoading(true);

    const sosDataItem: Omit<DataItem, 'id'> = {
      type: 'video',
      content: videoDataUri,
      name: `SOS Scan - ${new Date().toLocaleString()}`,
    };
    addDataItem(sosDataItem);

    try {
      const analysisResult = await generateSurvivalReport(
        {
          videoDataUris: [videoDataUri],
          textDescriptions: ['User initiated an emergency SOS scan of their immediate surroundings.'],
        },
        isOnline
      );

      const resultItem: Omit<DataItem, 'id'> = {
        type: 'result',
        content: 'Emergency Assessment Complete',
        resultData: analysisResult,
      };
      addDataItem(resultItem);
    } catch (error) {
      console.error('SOS Analysis failed:', error);
      toast({
        title: 'Analysis Failed',
        description: 'Could not generate emergency assessment. Please check your connection.',
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
      onComplete();
    }
  };

  if (isLoading) {
    return (
      <div className="w-full h-full flex flex-col items-center justify-center bg-black/50 rounded-lg hud-border border-destructive animate-in fade-in p-4">
        <div className="flex flex-col items-center justify-center h-full text-center text-destructive">
          <Loader2 className="h-16 w-16 animate-spin text-glow-destructive" />
          <p className="mt-4 font-headline text-2xl">ANALYZING THREATS...</p>
          <p className="text-muted-foreground">The AI is assessing your immediate environment.</p>
          <p className="mt-2 text-sm text-foreground/50">Using model: {isOnline ? 'GEMINI' : 'GEMMA'}</p>
        </div>
      </div>
    );
  }

  return (
    <MediaCaptureDialog
      mode="video"
      open={true} // The presence of SosFlow component triggers the dialog
      onClose={onComplete}
      onCapture={handleVideoCaptured}
      title="SOS Scan"
      description="This will begin a 5-second video recording for threats and resources. This is a simulation and will NOT contact emergency services."
      helperText="Slowly pan your camera to capture a full panoramic view of your surroundings for the most accurate analysis."
    />
  );
}
