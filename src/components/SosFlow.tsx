
'use client';

import { useToast } from '@/hooks/use-toast';
import type { DataItem } from './Feed';
import { MediaCaptureDialog } from './MediaCaptureDialog';
import { generateSurvivalReport } from '@/ai/flows/generate-survival-report';
import { sendDistressSignal } from '@/services/rescue';

interface SosFlowProps {
  onComplete: () => void;
  addDataItem: (item: Omit<DataItem, 'id'>) => void;
  isOnline: boolean;
  setLoading: (isLoading: boolean) => void;
}

export function SosFlow({ onComplete, addDataItem, isOnline, setLoading }: SosFlowProps) {
  const { toast } = useToast();

  const handleVideoCaptured = async (videoDataUri: string | null) => {
    // onComplete is now called by the Dialog's onClose prop, which handles all exit scenarios.
    // We just need to handle the success case here.
    if (!videoDataUri) {
      console.log('SOS flow cancelled by user.');
      // onComplete() is called automatically by the dialog's onOpenChange -> onClose
      return;
    }

    setLoading(true);

    try {
      // Step 1: Simulate sending distress signal
      const rescueResponse = await sendDistressSignal({ videoDataUri });
      const rescueDataItem: Omit<DataItem, 'id'> = {
        type: 'hint', // Use hint to make it stand out
        content: `<span class="text-destructive font-semibold">DISTRESS SIGNAL SENT</span>. Confirmation ID: ${rescueResponse.confirmationId}. Awaiting analysis.`,
        name: 'Distress Signal Confirmation'
      };
      addDataItem(rescueDataItem);

      // Step 2: Generate survival report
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

    } catch (error: any) {
      console.error('SOS Flow failed:', error);
      const errorMessage = error.message || 'An unknown error occurred.';
      if (errorMessage.includes('429')) {
         toast({
          title: 'API Rate Limit Exceeded',
          description: 'You have exceeded the request limit for the online model. Please switch to Offline Mode in settings and try again.',
          variant: 'destructive',
        });
      } else {
         toast({
          title: 'SOS Flow Failed',
          description: 'Could not complete the emergency protocol. Please check your connection and try again.',
          variant: 'destructive',
        });
      }
    } finally {
      setLoading(false);
      // onComplete() is called automatically by the dialog's onClose.
    }
  };

  // The entire flow is now handled within the MediaCaptureDialog callbacks.
  // This component just triggers the dialog.
  return (
    <MediaCaptureDialog
      mode="video"
      open={true} // The presence of SosFlow component triggers the dialog
      onClose={onComplete} // If user closes dialog via 'x', ESC, or Cancel button, this will be called.
      onCapture={handleVideoCaptured}
      title="SOS Scan"
      description="This will begin a 5-second video recording for threats and resources. This is a simulation and will NOT contact emergency services."
      helperText="Slowly pan your camera to capture a full panoramic view of your surroundings for the most accurate analysis."
    />
  );
}
