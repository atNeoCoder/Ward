'use client';

import { useToast } from '@/hooks/use-toast';
import type { DataItem } from './Feed';
import { MediaCaptureDialog } from './MediaCaptureDialog';
import { sendDistressSignal } from '@/services/rescue';
import { runOnlineAnalysisPlaceholder } from '@/ai/flows/online-analysis-placeholder';
import { runOfflineAnalysis } from '@/ai/flows/offline-analysis';
import { runSimulation } from '@/services/simulation';
import type { AnalysisInput, FinalReportOutput } from '@/ai/schemas';

interface SosFlowProps {
  onComplete: () => void;
  addDataItem: (item: Omit<DataItem, 'id' | 'timestamp'>) => Promise<DataItem>;
  isOnline: boolean;
  onAnalysisComplete: (item: DataItem) => void;
}

export function SosFlow({ onComplete, addDataItem, isOnline, onAnalysisComplete }: SosFlowProps) {
  const { toast } = useToast();

  const handleVideoCaptured = async (videoDataUri: string | null) => {
    if (!videoDataUri) {
      console.log('SOS flow cancelled by user.');
      onComplete();
      return;
    }

    try {
      const videoItem = await addDataItem({
        type: 'video',
        content: videoDataUri,
        name: `SOS Scan Video - ${new Date().toLocaleString()}`,
      });

      const rescueResponse = await sendDistressSignal({ videoDataUri });
      await addDataItem({
        type: 'hint',
        content: `<span class="text-destructive font-semibold">DISTRESS SIGNAL SENT</span>. Confirmation ID: ${rescueResponse.confirmationId}. Awaiting analysis.`,
        name: 'Distress Signal Confirmation'
      });
      
      // --- Run Analysis Directly Here ---
      try {
        const simulationResults = runSimulation({ facts: {} });
        
        const input: AnalysisInput = {
            photos: [], // No photos in SOS flow
            videoDataUris: [videoDataUri],
            voiceMemos: [],
            textDescriptions: [],
            simulation: simulationResults,
        };

        const finalReport: FinalReportOutput = isOnline
          ? await runOnlineAnalysisPlaceholder(input)
          : await runOfflineAnalysis(input);

        const resultItem = await addDataItem({
          type: 'result',
          content: 'Emergency Assessment Complete. Dashboard generated.',
          name: `SOS Analysis - ${new Date().toLocaleString()}`,
          resultData: finalReport,
        });

        // This is the key: call onAnalysisComplete to show the report
        onAnalysisComplete(resultItem);

      } catch (analysisError: any) {
        console.error('AI Analysis in SOS Flow failed:', analysisError);
        await addDataItem({
          type: 'hint',
          content: `<span class="text-destructive font-semibold">AI ANALYSIS FAILED</span>. Distress signal sent, but report generation failed.`,
          name: 'Analysis Failure'
        });
        toast({
          title: 'AI Analysis Failed',
          description: 'Could not generate report, but the distress signal was sent.',
          variant: 'destructive',
        });
        onComplete(); // Go back to main screen if analysis fails
      }
      
    } catch (error: any) {
      console.error('SOS Flow failed:', error);
      toast({
        title: 'SOS Flow Failed',
        description: 'Could not complete the emergency protocol. Please check your connection and try again.',
        variant: 'destructive',
      });
      onComplete();
    }
  };

  return (
    <MediaCaptureDialog
      mode="video"
      open={true}
      onClose={onComplete} 
      onCapture={handleVideoCaptured}
      title="SOS Scan"
      hideStopButton={true}
    />
  );
}
