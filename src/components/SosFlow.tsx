
'use client';

import { useToast } from '@/hooks/use-toast';
import type { DataItem } from './Feed';
import { MediaCaptureDialog } from './MediaCaptureDialog';
import { sendDistressSignal } from '@/services/rescue';
import { extractFactsFromData } from '@/ai/flows/extract-facts-from-data';
import { runSimulation, type SimulationResults } from '@/services/simulation';
import { generateFinalReport } from '@/ai/flows/generate-final-report';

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
    // This is called by the dialog when it's done. onComplete() will be called by the dialog's onClose.
    if (!videoDataUri) {
      console.log('SOS flow cancelled by user.');
      // onComplete() is already handled by the dialog's onClose
      return;
    }

    setLoading(true);

    try {
      // Step 1: Add the captured video to the data feed immediately.
      const videoDataItem = await addDataItem({
        type: 'video',
        content: videoDataUri,
        name: `SOS Scan Video - ${new Date().toLocaleString()}`,
      });

      // Step 2: Simulate sending distress signal
      const rescueResponse = await sendDistressSignal({ videoDataUri });
      await addDataItem({
        type: 'hint',
        content: `<span class="text-destructive font-semibold">DISTRESS SIGNAL SENT</span>. Confirmation ID: ${rescueResponse.confirmationId}. Awaiting analysis.`,
        name: 'Distress Signal Confirmation'
      });
      
      // Step 3: Run the full analysis pipeline
      try {
        await addDataItem({ type: 'hint', name: 'Analysis Update', content: `<span class="font-semibold text-primary">SOS Received. Analyzing video to extract key facts...</span>`});
        const facts = await extractFactsFromData({ videoDataUris: [videoDataUri] });

        await addDataItem({ type: 'hint', name: 'Analysis Update', content: `<span class="font-semibold text-primary">Facts extracted. Running survival simulations...</span>`});
        const simulationResults = runSimulation({ facts });
        
        await addDataItem({ type: 'hint', name: 'Analysis Update', content: `<span class="font-semibold text-primary">Simulations complete. Generating final dashboard...</span>`});
        const finalReport = await generateFinalReport({ facts, simulation: simulationResults });

        const resultItem = await addDataItem({
          type: 'result',
          content: 'Emergency Assessment Complete. Dashboard generated.',
          name: `SOS Analysis - ${new Date().toLocaleString()}`,
          resultData: finalReport,
        });

        onAnalysisComplete(resultItem); // Automatically show the new report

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
      // onComplete is handled by the dialog's onClose, which this component triggers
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
