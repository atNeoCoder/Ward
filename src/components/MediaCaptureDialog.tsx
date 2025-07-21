
'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { Camera, Move } from 'lucide-react';
import { Alert, AlertTitle, AlertDescription as AlertDesc } from './ui/alert';

const VIDEO_CAPTURE_DURATION_SECONDS = 5;
const PHOTO_CAPTURE_TIMEOUT_SECONDS = 30;

interface MediaCaptureDialogProps {
  mode: 'photo' | 'video';
  open: boolean;
  onClose: () => void;
  onCapture: (dataUri: string | null) => void;
  title: string;
}

export function MediaCaptureDialog({
  mode,
  open,
  onClose,
  onCapture,
  title,
}: MediaCaptureDialogProps) {
  const [countdown, setCountdown] = useState(VIDEO_CAPTURE_DURATION_SECONDS);
  const [hasCameraPermission, setHasCameraPermission] = useState<boolean | null>(null);
  const { toast } = useToast();
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recordedChunksRef = useRef<Blob[]>([]);
  const countdownTimerRef = useRef<NodeJS.Timeout | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const isCancelledRef = useRef(false);

  const stopCountdown = useCallback(() => {
    if (countdownTimerRef.current) {
      clearTimeout(countdownTimerRef.current);
      countdownTimerRef.current = null;
    }
  }, []);
  
  const cleanup = useCallback(() => {
    stopCountdown();
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
        videoRef.current.srcObject = null;
    }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
      mediaRecorderRef.current.stop();
    }
    mediaRecorderRef.current = null;
    recordedChunksRef.current = [];
  }, [stopCountdown]);

  const handleClose = useCallback(() => {
    cleanup();
    onClose();
  }, [cleanup, onClose]);

  const handleCancel = useCallback(() => {
    isCancelledRef.current = true;
    onCapture(null); // Explicitly signal that capture was cancelled
    handleClose();
  }, [onCapture, handleClose]);

  // Request camera permission and set up stream
  useEffect(() => {
    if (!open) {
      cleanup();
      return;
    }
    
    isCancelledRef.current = false; // Reset cancellation flag on open
    setCountdown(mode === 'video' ? VIDEO_CAPTURE_DURATION_SECONDS : PHOTO_CAPTURE_TIMEOUT_SECONDS);
    setHasCameraPermission(null);

    const getCamera = async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: mode === 'video' });
        if (isCancelledRef.current) {
            stream.getTracks().forEach(track => track.stop());
            return;
        };
        streamRef.current = stream;
        setHasCameraPermission(true);

        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.onloadedmetadata = () => {
            videoRef.current?.play().catch((e) => console.error("Video play failed:", e));
          };
        }
        if (mode === 'video') {
            startRecording(stream);
        }
      } catch (error) {
        console.error('Error accessing camera:', error);
        setHasCameraPermission(false);
        toast({
          variant: 'destructive',
          title: 'Camera Access Denied',
          description: 'Please enable camera permissions in your browser settings.',
        });
        handleCancel(); // Automatically cancel if permissions are denied
      }
    };

    getCamera();

    return () => {
      cleanup();
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, mode]);
  
  // Countdown timer effect
  useEffect(() => {
    if (open && hasCameraPermission) {
      if (countdown <= 0) {
        stopCountdown();
        if (mode === 'video') {
          if (mediaRecorderRef.current && mediaRecorderRef.current.state === "recording") {
              mediaRecorderRef.current.stop();
          }
        } else { // Photo mode timeout
            toast({
                title: 'Photo Canceled',
                description: 'Camera was closed due to inactivity.',
                variant: 'default'
            })
            handleCancel();
        }
      } else {
        countdownTimerRef.current = setTimeout(() => setCountdown((c) => c - 1), 1000);
      }
    }
    return () => stopCountdown();
  }, [open, countdown, hasCameraPermission, mode, stopCountdown, handleCancel, toast]);

  const startRecording = (stream: MediaStream) => {
    mediaRecorderRef.current = new MediaRecorder(stream);
    recordedChunksRef.current = [];

    mediaRecorderRef.current.ondataavailable = (event) => {
      if (event.data.size > 0) {
        recordedChunksRef.current.push(event.data);
      }
    };

    mediaRecorderRef.current.onstop = () => {
      if (isCancelledRef.current) {
        console.log("Recording stopped due to cancellation. No data will be processed.");
        return;
      }
      
      if (recordedChunksRef.current.length === 0) {
        onCapture(null);
        handleClose();
        return;
      }
      
      const videoBlob = new Blob(recordedChunksRef.current, { type: 'video/webm' });
      recordedChunksRef.current = [];
      const reader = new FileReader();
      reader.readAsDataURL(videoBlob);
      
      reader.onloadend = () => {
        const base64Video = reader.result as string;
        onCapture(base64Video);
        handleClose();
      };
      
      reader.onerror = () => {
        onCapture(null);
        handleClose();
      }
    };

    mediaRecorderRef.current.start();
  };

  const takePhoto = () => {
    stopCountdown();
    if (videoRef.current && canvasRef.current) {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      const context = canvas.getContext('2d');
      if (context) {
        context.drawImage(video, 0, 0, video.videoWidth, video.videoHeight);
        const dataUri = canvas.toDataURL('image/jpeg');
        onCapture(dataUri);
        handleClose();
      } else {
        onCapture(null);
        handleClose();
      }
    }
  };
  
  const getActionText = () => {
    if (mode === 'video') {
        if (countdown > 0) return `RECORDING...`;
        return 'PROCESSING...';
    }
    return `PHOTO MODE`;
  }
  
  const getDescription = () => {
      if (mode === 'video') {
          return `This will begin a 5-second video recording for threats and resources. This is a simulation and will NOT contact emergency services.`;
      }
      return `The camera will close automatically after 30 seconds of inactivity.`;
  }
  
  const getHelperText = () => {
    if (mode === 'video') {
        return "Slowly pan your camera to capture a full panoramic view of your surroundings for the most accurate analysis.";
    }
    return "Capture a clear, steady image of your surroundings or items of interest.";
  }


  return (
    <Dialog open={open} onOpenChange={(isOpen) => !isOpen && handleCancel()}>
      <DialogContent className="max-w-3xl hud-border">
        <DialogHeader>
          <DialogTitle className="font-headline text-2xl text-primary text-glow-primary">{title}</DialogTitle>
          <DialogDescription className="text-muted-foreground">{getDescription()}</DialogDescription>
        </DialogHeader>
        
        <div className="flex flex-col items-center gap-4">
            <div className="relative w-full max-w-md aspect-video rounded-md overflow-hidden mx-auto hud-border border-primary/50">
                <video ref={videoRef} className="w-full h-full object-cover bg-black" muted playsInline />
                <canvas ref={canvasRef} className="hidden"></canvas>
            </div>

            {mode === 'video' && (
                <div className="font-mono text-7xl text-destructive text-glow-destructive tabular-nums bg-black/50 px-4 py-2 rounded-md">
                    {countdown}
                </div>
            )}
            
             <p className="font-headline text-lg text-primary">{getActionText()}</p>
            
            <div className="flex items-center gap-3 text-foreground/80 bg-black/30 p-3 rounded-lg border border-border max-w-md text-center mx-auto">
                {mode === 'video' ? <Move className="h-8 w-8 text-primary flex-shrink-0" /> : <Camera className="h-8 w-8 text-primary flex-shrink-0" />}
                <p className="text-sm">{getHelperText()}</p>
            </div>

            {hasCameraPermission === false && (
                <Alert variant="destructive" className="mt-4 max-w-md mx-auto">
                <AlertTitle>Camera Access Required</AlertTitle>
                <AlertDesc>
                    Please allow camera access in your browser to use this feature. You may need to refresh the page.
                </AlertDesc>
                </Alert>
            )}
        </div>

        <DialogFooter className="mt-4 flex-row justify-center">
            {mode === 'photo' ? (
                <div className="flex w-full justify-center gap-4">
                    <Button variant="outline" onClick={handleCancel} className="w-32 h-12 text-lg">Cancel</Button>
                    <Button onClick={takePhoto} className="w-48 h-12 text-lg">Take Photo</Button>
                </div>
            ) : (
                 <Button variant="outline" onClick={handleCancel} className="w-48 h-12 text-lg">
                    Cancel Scan
                 </Button>
            )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
