
'use client';

import { useState, useEffect } from 'react';
import type { DataItem } from './Feed';
import type { SurvivalReportInput, ExtractedFacts, FinalReportOutput, Photo } from '@/ai/schemas';
import { extractFactsFromData } from '@/ai/flows/extract-facts-from-data';
import { runSimulation, type SimulationResults } from '@/services/simulation';
import { generateFinalReport } from '@/ai/flows/generate-final-report';
import { useToast } from '@/hooks/use-toast';
import { Loader2, BotMessageSquare } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';

interface AnalysisPipelineProps {
  collectedData: DataItem[];
  isOnline: boolean;
  setLoading: (loading: boolean) => void;
  onComplete: (newItem: DataItem | null) => void;
  addDataItem: (item: Omit<DataItem, 'id' | 'timestamp'>) => Promise<DataItem>;
}

type PipelineStatus =
  | 'idle'
  | 'extracting_facts'
  | 'simulating'
  | 'generating_report'
  | 'complete'
  | 'failed';

const STATUS_MESSAGES: Record<PipelineStatus, string> = {
  idle: 'Preparing for analysis...',
  extracting_facts: 'Step 1/3: Analyzing photos, videos, and notes to extract key facts...',
  simulating: 'Step 2/3: Running 1,000 survival simulations based on extracted facts...',
  generating_report: 'Step 3/3: Compiling final report and survival dashboard...',
  complete: 'Analysis complete. Displaying survival dashboard.',
  failed: 'Analysis failed. Please review the log for details.',
};

const extractMimeType = (dataUri: string): string => {
    const match = dataUri.match(/^data:(.*?);base64,/);
    return match ? match[1] : 'application/octet-stream'; // Default MIME type
}

export function AnalysisPipeline({ 
  collectedData, 
  isOnline, 
  setLoading, 
  onComplete,
  addDataItem,
}: AnalysisPipelineProps) {
  const [status, setStatus] = useState<PipelineStatus>('idle');
  const [error, setError] = useState<string | null>(null);
  const { toast } = useToast();

  useEffect(() => {
    const runPipeline = async () => {
      setLoading(true);

      // This helper updates status and adds an item to the feed log
      const updateStatus = async (newStatus: PipelineStatus) => {
        setStatus(newStatus);
        const message = STATUS_MESSAGES[newStatus];
        if (message) {
          await addDataItem({
            type: 'hint',
            content: `<span class="font-semibold text-primary">${message}</span>`,
            name: 'Analysis Update'
          });
        }
      };

      try {
        // Step 1: Extract Facts
        await updateStatus('extracting_facts');
        
        const photos: Photo[] = collectedData
            .filter(d => d.type === 'photo')
            .map(d => ({ uri: d.content, mimeType: extractMimeType(d.content) }));

        const input: SurvivalReportInput = {
          photos: photos,
          videoDataUris: collectedData.filter(d => d.type === 'video').map(d => d.content),
          // For now, we are not implementing audio transcription on device
          voiceMemos: collectedData.filter(d => d.type === 'voice').map(d => "User provided a voice memo."),
          textDescriptions: collectedData.filter(d => d.type === 'text').map(d => d.content),
        };
        const facts: ExtractedFacts = await extractFactsFromData(input);

        // Step 2: Run Simulation
        await updateStatus('simulating');
        // The simulation runs client-side, no need for an async call to a server
        const simulationResults: SimulationResults = runSimulation({ facts });
        
        // Step 3: Generate Final Report
        await updateStatus('generating_report');
        const finalReport: FinalReportOutput = await generateFinalReport({
            facts,
            simulation: simulationResults
        });

        // Step 4: Finalize and complete
        await updateStatus('complete');
        const resultItem: Omit<DataItem, 'id' | 'timestamp'> = {
          type: 'result',
          content: 'Survival Analysis Complete. Dashboard generated.',
          name: `Analysis Report - ${new Date().toLocaleString()}`,
          resultData: finalReport,
        };
        const newItem = await addDataItem(resultItem);

        onComplete(newItem);

      } catch (e: any) {
        console.error('Analysis pipeline failed:', e);
        setError(e.message);
        setStatus('failed');
        toast({
          title: 'Analysis Pipeline Failed',
          description: e.message || 'An unknown error occurred during analysis.',
          variant: 'destructive',
          duration: 10000,
        });
        onComplete(null);
      } finally {
        setLoading(false);
      }
    };

    runPipeline();
    // We only want this to run once when the component mounts.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="flex flex-col items-center justify-center h-full p-4 animate-in fade-in">
        <Card className="w-full max-w-md bg-transparent hud-border">
            <CardHeader className="items-center text-center">
                <BotMessageSquare className="h-12 w-12 text-primary text-glow-primary" />
                <CardTitle className="font-headline text-3xl text-primary text-glow-primary">
                    Analysis in Progress
                </CardTitle>
            </CardHeader>
            <CardContent className="text-center space-y-4">
                <p className="text-muted-foreground min-h-[40px]">
                    {STATUS_MESSAGES[status]}
                </p>
                {status !== 'failed' && <Loader2 className="h-8 w-8 animate-spin text-primary mx-auto" />}
                {error && (
                    <div className="text-destructive text-sm bg-destructive/10 p-3 rounded-md border border-destructive/50">
                        <p className="font-bold">Error Details:</p>
                        <p>{error}</p>
                    </div>
                )}
            </CardContent>
        </Card>
    </div>
  );
}
