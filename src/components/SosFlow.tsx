'use client';

import { useState, useEffect } from 'react';
import type { SurvivalReportOutput } from '@/ai/flows/generate-survival-report';
import { generateSurvivalReport } from '@/ai/flows/generate-survival-report';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import { Loader2, BotMessageSquare } from 'lucide-react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from './ui/card';

const SCAN_DURATION_SECONDS = 5;

export function SosFlow() {
  const [stage, setStage] = useState<'confirm' | 'scanning' | 'loading' | 'result'>('confirm');
  const [countdown, setCountdown] = useState(SCAN_DURATION_SECONDS);
  const [result, setResult] = useState<SurvivalReportOutput | null>(null);
  const { toast } = useToast();

  useEffect(() => {
    if (stage !== 'scanning') return;

    if (countdown <= 0) {
      setStage('loading');
      handleScanComplete();
      return;
    }

    const timer = setTimeout(() => {
      setCountdown(countdown - 1);
    }, 1000);

    return () => clearTimeout(timer);
  }, [stage, countdown]);

  const handleScanComplete = async () => {
    try {
      const analysisResult = await generateSurvivalReport({
        photoDataUris: ['data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII='],
        voiceMemos: [],
        textDescriptions: ["User initiated an emergency SOS scan of their immediate surroundings."],
      });
      setResult(analysisResult);
      setStage('result');
    } catch (error) {
      console.error('SOS Analysis failed:', error);
      toast({
        title: 'Analysis Failed',
        description: 'Could not generate emergency assessment. Please check your connection.',
        variant: 'destructive',
      });
      setStage('confirm'); 
    }
  };

  const resetFlow = () => {
    setStage('confirm');
    setCountdown(SCAN_DURATION_SECONDS);
    setResult(null);
  }

  if (stage === 'scanning') {
    return (
      <div className="w-full h-full flex flex-col items-center justify-center bg-black/50 rounded-lg hud-border border-destructive animate-in fade-in">
        <p className="font-headline text-2xl text-destructive text-glow-destructive">SCANNING SURROUNDINGS</p>
        <div className="my-8 font-mono text-8xl text-destructive text-glow-destructive tabular-nums">
          {countdown}
        </div>
        <div className="flex gap-4">
            <Button variant="outline" onClick={resetFlow}>Cancel</Button>
            <Button variant="destructive" onClick={() => setCountdown(SCAN_DURATION_SECONDS)}>Restart Scan</Button>
        </div>
      </div>
    );
  }

  if (stage === 'loading') {
    return (
      <div className="flex flex-col items-center justify-center h-full text-center text-destructive">
        <Loader2 className="h-16 w-16 animate-spin text-glow-destructive" />
        <p className="mt-4 font-headline text-2xl">ANALYZING THREATS...</p>
        <p className="text-muted-foreground">The AI is assessing your immediate environment.</p>
      </div>
    );
  }

  if (stage === 'result' && result) {
    return (
         <Card className="bg-transparent border-destructive/50 hud-border animate-in fade-in">
             <CardHeader className="flex flex-row items-center gap-4">
                <BotMessageSquare className="h-10 w-10 text-destructive text-glow-destructive" />
                <div>
                    <CardTitle className="font-headline text-3xl text-destructive text-glow-destructive">Emergency Assessment</CardTitle>
                    <CardDescription className="text-destructive/80">Immediate AI-generated survival tips.</CardDescription>
                </div>
            </CardHeader>
            <CardContent className="space-y-6">
                <div>
                    <h3 className="font-headline text-xl text-accent text-glow-accent mb-2">Survival Recommendations</h3>
                    <p className="text-foreground/80 whitespace-pre-wrap">{result.survivalRecommendations}</p>
                </div>
                <div>
                    <h3 className="font-headline text-xl text-accent text-glow-accent mb-2">Environmental Risk Assessments</h3>
                    <p className="text-foreground/80 whitespace-pre-wrap">{result.environmentalRiskAssessments}</p>
                </div>
                <Button onClick={resetFlow} className="w-full mt-6" variant="destructive">
                    Acknowledge and Reset
                </Button>
            </CardContent>
        </Card>
    );
}

  return (
    <div className="flex items-center justify-center h-full">
      <AlertDialog defaultOpen>
        <AlertDialogContent className="hud-border">
          <AlertDialogHeader>
            <AlertDialogTitle className="font-headline text-2xl text-destructive text-glow-destructive">
              Confirm SOS Scan?
            </AlertDialogTitle>
            <AlertDialogDescription className="text-muted-foreground">
              This will begin an immediate scan of your surroundings for threats and resources. This is a simulation and will NOT contact emergency services.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={resetFlow}>Stand Down</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => setStage('scanning')}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Initiate Scan
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
