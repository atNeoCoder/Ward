
'use client';

import { useState, useEffect } from 'react';
import type { DataItem } from './Feed';
import type { AnalysisInput, FinalReportOutput, Photo, SimulationFacts } from '@/ai/schemas';
import { generateAnalysisReport } from '@/ai/flows/extract-facts-from-data';
import { runSimulation, type SimulationResults } from '@/services/simulation';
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
  | 'simulating'
  | 'generating_report'
  | 'complete'
  | 'failed';

const STATUS_MESSAGES: Record<PipelineStatus, string> = {
  idle: 'Preparing for analysis...',
  simulating: 'Step 1/2: Running 1,000 survival simulations based on known facts...',
  generating_report: 'Step 2/2: Compiling all data and generating final report...',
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
        // Step 1: Run Simulation.
        await updateStatus('simulating');
        // The simulation runs on minimal initial data.
        const simulationResults: SimulationResults = runSimulation({ facts: {} });

        // Convert full simulation results to the simplified, robust SimulationFacts format.
        const simulationFacts: SimulationFacts = {
          water: {
            forecastHours: simulationResults.resourceDepletion.water?.medianHours ?? 0,
            percentage: simulationResults.resourceDepletion.water?.percentage ?? 0,
          },
          food: {
            forecastHours: simulationResults.resourceDepletion.food?.medianHours ?? 0,
            percentage: simulationResults.resourceDepletion.food?.percentage ?? 0,
          },
          deviceBattery: {
            forecastHours: simulationResults.resourceDepletion.deviceBattery?.medianHours ?? 0,
            percentage: simulationResults.resourceDepletion.deviceBattery?.percentage ?? 0,
          },
        };

        // Step 2: Generate Final Report in one go
        await updateStatus('generating_report');
        
        const photos: Photo[] = collectedData
            .filter(d => d.type === 'photo')
            .map(d => ({ uri: d.content, mimeType: extractMimeType(d.content) }));

        const input: AnalysisInput = {
          photos: photos,
          videoDataUris: collectedData.filter(d => d.type === 'video').map(d => d.content),
          textDescriptions: collectedData.filter(d => d.type === 'text').map(d => d.content),
          simulation: simulationFacts, // Pass the simplified, safe simulation facts
        };

        const finalReport: FinalReportOutput = await generateAnalysisReport(input);

        // Step 3: Finalize and complete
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
