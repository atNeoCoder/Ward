
'use client';

import { useToast } from '@/hooks/use-toast';
import type { DataItem } from './Feed';
import { MediaCaptureDialog } from './MediaCaptureDialog';
import { sendDistressSignal } from '@/services/rescue';
import { runOnlineAnalysisPlaceholder } from '@/ai/flows/online-analysis-placeholder';
import { runSimulation } from '@/services/simulation';

interface SosFlowProps {
  onComplete: () => void;
  addDataItem: (item: Omit<DataItem, 'id' | 'timestamp'>) => Promise<DataItem>;
  isOnline: boolean;
  setLoading: (isLoading: boolean) => void;
  onAnalysisComplete: (item: DataItem) => void;
}

export function SosFlow({ onComplete, addDataItem, isOnline, setLoading, onAnalysisComplete }: SosFlowProps) {
  const { toast } = useToast();

  const handleVideoCaptured = async (videoDataUri: string | null) => {
    if (!videoDataUri) {
      console.log('SOS flow cancelled by user.');
      return;
    }

    setLoading(true);

    try {
      await addDataItem({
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
      
      try {
        await addDataItem({ type: 'hint', name: 'Analysis Update', content: `<span class="font-semibold text-primary">SOS Received. Running simulations and generating report...</span>`});
        
        // Run simulation with dummy data as AI will extract real facts
        const simulationResults = runSimulation({ facts: {} });
        
        const finalReport = await runOnlineAnalysisPlaceholder({ 
            photos: [],
            videoDataUris: [videoDataUri],
            voiceMemos: [],
            textDescriptions: [],
            simulation: simulationResults,
        });

        const resultItem = await addDataItem({
          type: 'result',
          content: 'Emergency Assessment Complete. Dashboard generated.',
          name: `SOS Analysis - ${new Date().toLocaleString()}`,
          resultData: finalReport,
        });

        onAnalysisComplete(resultItem);

      } catch (analysisError: any) {
        console.error('AI Analysis in SOS Flow failed:', analysisError);
        await addDataItem({
          type: 'hint',
          content: `<span class="text-destructive font-semibold">AI ANALYSIS FAILED</span>. Distress signal sent, but AI models are unreachable.`,
          name: 'Analysis Failure'
        });
        toast({
          title: 'AI Analysis Failed',
          description: 'Could not generate report, but the distress signal was sent and video was saved. You can try running a manual analysis later.',
          variant: 'destructive',
        });
      }
      
    } catch (error: any) {
      console.error('SOS Flow failed:', error);
      toast({
        title: 'SOS Flow Failed',
        description: 'Could not complete the emergency protocol. Please check your connection and try again.',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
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
