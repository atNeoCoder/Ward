
'use client';

import { useToast } from '@/hooks/use-toast';
import type { DataItem } from './Feed';
import { MediaCaptureDialog } from './MediaCaptureDialog';
import { generateSurvivalReport } from '@/ai/flows/generate-survival-report';
import { sendDistressSignal } from '@/services/rescue';

interface SosFlowProps {
  onComplete: () => void;
  addDataItem: (item: Omit<DataItem, 'id' | 'timestamp'>) => void;
  isOnline: boolean;
  setLoading: (isLoading: boolean) => void;
}

export function SosFlow({ onComplete, addDataItem, isOnline, setLoading }: SosFlowProps) {
  const { toast } = useToast();

  const handleVideoCaptured = async (videoDataUri: string | null) => {
    if (!videoDataUri) {
      console.log('SOS flow cancelled by user.');
      // onComplete() is called by the dialog's onClose handler
      return;
    }

    setLoading(true);

    try {
      // Step 1: Add the captured video to the data feed immediately.
      // This ensures data is not lost if the subsequent steps fail.
      const videoDataItem: Omit<DataItem, 'id' | 'timestamp'> = {
        type: 'video',
        content: videoDataUri,
        name: `SOS Scan Video - ${new Date().toLocaleString()}`,
      };
      addDataItem(videoDataItem);

      // Step 2: Simulate sending distress signal
      const rescueResponse = await sendDistressSignal({ videoDataUri });
      const rescueDataItem: Omit<DataItem, 'id' | 'timestamp'> = {
        type: 'hint',
        content: `<span class="text-destructive font-semibold">DISTRESS SIGNAL SENT</span>. Confirmation ID: ${rescueResponse.confirmationId}. Awaiting analysis.`,
        name: 'Distress Signal Confirmation'
      };
      addDataItem(rescueDataItem);
      
      // Step 3: Attempt to generate survival report. This might fail.
      try {
        const analysisResult = await generateSurvivalReport(
          {
            videoDataUris: [videoDataUri],
            textDescriptions: ['User initiated an emergency SOS scan of their immediate surroundings.'],
          },
          isOnline
        );

        const resultItem: Omit<DataItem, 'id' | 'timestamp'> = {
          type: 'result',
          content: 'Emergency Assessment Complete',
          resultData: analysisResult,
        };
        addDataItem(resultItem);

      } catch (analysisError: any) {
        // This catch block handles failures specifically from the AI analysis.
        console.error('AI Analysis in SOS Flow failed:', analysisError);
        const errorMessage = analysisError.message || 'An unknown error occurred.';
         if (errorMessage.includes('429')) {
             toast({
              title: 'Analysis Failed: API Rate Limit',
              description: 'Online model quota exceeded. The video was saved. You can try running "Survival Analysis" in Offline Mode.',
              variant: 'destructive',
            });
          } else {
             toast({
              title: 'Analysis Failed',
              description: 'Could not generate report, but the video was saved. You can try again later from the Analysis page.',
              variant: 'destructive',
            });
          }
      }
      
    } catch (error: any) {
      // This is a fallback for other unexpected errors in the flow (e.g., distress signal failed)
      console.error('SOS Flow failed:', error);
      toast({
        title: 'SOS Flow Failed',
        description: 'Could not complete the emergency protocol. Please check your connection and try again.',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
      // onComplete() is called by the dialog's onClose handler, so no need to call it here.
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
