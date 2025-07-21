'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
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
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { Loader2, BotMessageSquare } from 'lucide-react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from './ui/card';
import type { DataItem } from './Feed';
import { Alert, AlertTitle, AlertDescription as AlertDesc } from './ui/alert';

const SCAN_DURATION_SECONDS = 5;

interface SosFlowProps {
  onComplete: () => void;
  addDataItem: (item: Omit<DataItem, 'id'>) => void;
  isOnline: boolean;
}

export function SosFlow({ onComplete, addDataItem, isOnline }: SosFlowProps) {
  const [stage, setStage] = useState<'confirm' | 'scanning' | 'loading' | 'result'>('confirm');
  const [countdown, setCountdown] = useState(SCAN_DURATION_SECONDS);
  const [result, setResult] = useState<SurvivalReportOutput | null>(null);
  const { toast } = useToast();
  const videoRef = useRef<HTMLVideoElement>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const [hasCameraPermission, setHasCameraPermission] = useState<boolean | null>(null);
  const recordedChunksRef = useRef<Blob[]>([]);

  const resetFlow = useCallback((shouldExit: boolean = false) => {
    setStage('confirm');
    setCountdown(SCAN_DURATION_SECONDS);
    setResult(null);
    if (mediaRecorderRef.current?.stream) {
        mediaRecorderRef.current.stream.getTracks().forEach(track => track.stop());
    }
    mediaRecorderRef.current = null;
    if (shouldExit) {
        onComplete();
    }
  }, [onComplete]);

  const startScan = useCallback(async () => {
    if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ video: true });
            setHasCameraPermission(true);

            if (videoRef.current) {
                videoRef.current.srcObject = stream;
                // Defer playing to onloadedmetadata event listener to avoid race conditions
            }
            
            setStage('scanning'); // Move to scanning stage immediately after getting permission
            
            mediaRecorderRef.current = new MediaRecorder(stream);
            recordedChunksRef.current = []; // Clear previous chunks

            mediaRecorderRef.current.ondataavailable = (event) => {
                if (event.data.size > 0) {
                recordedChunksRef.current.push(event.data);
                }
            };
            
            mediaRecorderRef.current.onstop = () => {
                const videoBlob = new Blob(recordedChunksRef.current, { type: mediaRecorderRef.current?.mimeType || 'video/webm' });
                recordedChunksRef.current = [];
                const reader = new FileReader();
                reader.readAsDataURL(videoBlob);
                reader.onloadend = async () => {
                    const base64Video = reader.result as string;
                    
                    const sosDataItem: Omit<DataItem, 'id'> = {
                        type: 'video',
                        content: base64Video,
                        name: `SOS Scan - ${new Date().toLocaleString()}`
                    };
                    addDataItem(sosDataItem);

                    try {
                        const analysisResult = await generateSurvivalReport({
                            videoDataUris: [base64Video],
                            textDescriptions: ["User initiated an emergency SOS scan of their immediate surroundings."],
                        }, isOnline);
                        setResult(analysisResult);
                        setStage('result');
                    } catch (error) {
                        console.error('SOS Analysis failed:', error);
                        toast({
                            title: 'Analysis Failed',
                            description: 'Could not generate emergency assessment. Please check your connection.',
                            variant: 'destructive',
                        });
                        resetFlow(true);
                    }
                };
            };

            mediaRecorderRef.current.start();
            
        } catch (error) {
            console.error('Error accessing camera:', error);
            setHasCameraPermission(false);
            toast({
                variant: 'destructive',
                title: 'Camera Access Denied',
                description: 'Please enable camera permissions in your browser settings to use this feature.',
            });
            resetFlow(false); // Stay on the confirm screen, but show error
        }
    } else {
        toast({
            variant: 'destructive',
            title: 'Unsupported Browser',
            description: 'Your browser does not support camera access.',
        });
    }
  }, [toast, addDataItem, isOnline, resetFlow]);

  useEffect(() => {
    let timer: NodeJS.Timeout;
    if (stage === 'scanning' && hasCameraPermission) {
      if (countdown <= 0) {
        setStage('loading');
        if (mediaRecorderRef.current && mediaRecorderRef.current.state === "recording") {
            mediaRecorderRef.current?.stop();
        }
      } else {
        timer = setTimeout(() => setCountdown(c => c - 1), 1000);
      }
    }
    return () => clearTimeout(timer);
  }, [stage, countdown, hasCameraPermission]);
  
  useEffect(() => {
    const videoElement = videoRef.current;
    if (stage === 'scanning' && videoElement && videoElement.srcObject) {
      const handleCanPlay = () => {
        videoElement.play().catch(e => console.error("Video play failed:", e));
      };
      
      videoElement.addEventListener('canplay', handleCanPlay);

      // Sometimes canplay doesn't fire if the video is already ready
      if (videoElement.readyState >= 3) { // HAVE_FUTURE_DATA
        handleCanPlay();
      }

      return () => {
        videoElement.removeEventListener('canplay', handleCanPlay);
      };
    }
  }, [stage]);


  useEffect(() => {
    // Cleanup stream on component unmount
    return () => {
        if (mediaRecorderRef.current?.stream) {
            mediaRecorderRef.current.stream.getTracks().forEach(track => track.stop());
        }
    };
  }, []);

  if (stage === 'scanning' || stage === 'loading') {
    return (
      <div className="w-full h-full flex flex-col items-center justify-center bg-black/50 rounded-lg hud-border border-destructive animate-in fade-in p-4">
        {stage === 'scanning' && (
            <>
                <div className="w-full max-w-md aspect-video rounded-md overflow-hidden mb-4 hud-border border-destructive/50">
                    <video ref={videoRef} className="w-full h-full object-cover bg-black" muted playsInline />
                </div>
                
                {hasCameraPermission === false && (
                <Alert variant="destructive" className="mb-4">
                    <AlertTitle>Camera Access Required</AlertTitle>
                    <AlertDesc>
                        Please allow camera access in your browser to use this feature. You may need to refresh the page.
                    </AlertDesc>
                </Alert>
                )}

                <p className="font-headline text-2xl text-destructive text-glow-destructive">RECORDING SURROUNDINGS</p>
                <div className="my-4 font-mono text-8xl text-destructive text-glow-destructive tabular-nums">
                {countdown}
                </div>
                <div className="flex gap-4">
                    <Button variant="outline" onClick={() => resetFlow(true)}>Cancel</Button>
                </div>
            </>
        )}
        {stage === 'loading' && (
            <div className="flex flex-col items-center justify-center h-full text-center text-destructive">
                <Loader2 className="h-16 w-16 animate-spin text-glow-destructive" />
                <p className="mt-4 font-headline text-2xl">ANALYZING THREATS...</p>
                <p className="text-muted-foreground">The AI is assessing your immediate environment.</p>
                <p className="mt-2 text-sm text-foreground/50">Using model: {isOnline ? 'GEMINI' : 'GEMMA'}</p>
            </div>
        )}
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
                    <CardDescription className="text-destructive/80">Immediate AI-generated survival tips. Model: {isOnline ? 'GEMINI' : 'GEMMA'}</CardDescription>
                </div>
            </CardHeader>
            <CardContent className="space-y-6">
                 <div>
                    <h3 className="font-headline text-xl text-accent text-glow-accent mb-2">Resource Forecasts</h3>
                    <p className="text-foreground/80 whitespace-pre-wrap">{result.resourceForecasts}</p>
                </div>
                <div>
                    <h3 className="font-headline text-xl text-accent text-glow-accent mb-2">Environmental Risk Assessments</h3>
                    <p className="text-foreground/80 whitespace-pre-wrap">{result.environmentalRiskAssessments}</p>
                </div>
                <div>
                    <h3 className="font-headline text-xl text-accent text-glow-accent mb-2">Survival Recommendations</h3>
                    <p className="text-foreground/80 whitespace-pre-wrap">{result.survivalRecommendations}</p>
                </div>
                <Button onClick={() => resetFlow(true)} className="w-full mt-6" variant="destructive">
                    Acknowledge and Close
                </Button>
            </CardContent>
        </Card>
    );
}

  return (
    <div className="flex items-center justify-center h-full">
      <AlertDialog defaultOpen onOpenChange={(open) => !open && resetFlow(true)}>
        <AlertDialogContent className="hud-border">
          <AlertDialogHeader>
            <AlertDialogTitle className="font-headline text-2xl text-destructive text-glow-destructive">
              Confirm SOS Scan?
            </AlertDialogTitle>
            <AlertDialogDescription className="text-muted-foreground">
              This will begin an immediate video recording of your surroundings for threats and resources. This is a simulation and will NOT contact emergency services.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => resetFlow(true)}>Stand Down</AlertDialogCancel>
            <AlertDialogAction
              onClick={(e) => { 
                e.preventDefault();
                startScan();
              }}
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
