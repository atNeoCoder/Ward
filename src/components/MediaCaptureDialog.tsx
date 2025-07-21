
'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { Camera, Move, Mic } from 'lucide-react';
import { Alert, AlertTitle, AlertDescription as AlertDesc } from './ui/alert';

const VIDEO_CAPTURE_DURATION_SECONDS = 10;
const PHOTO_CAPTURE_TIMEOUT_SECONDS = 30;
const VOICE_CAPTURE_DURATION_SECONDS = 60;


interface MediaCaptureDialogProps {
  mode: 'photo' | 'video' | 'voice';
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
  const [countdown, setCountdown] = useState(0);
  const [hasCameraPermission, setHasCameraPermission] = useState<boolean | null>(null);
  const [hasMicPermission, setHasMicPermission] = useState<boolean | null>(null);
  const { toast } = useToast();
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const audioVisualizerRef = useRef<HTMLCanvasElement>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recordedChunksRef = useRef<Blob[]>([]);
  const countdownTimerRef = useRef<NodeJS.Timeout | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const visualizerFrameRef = useRef<number | null>(null);
  const isCancelledRef = useRef(false);

  const stopCountdown = useCallback(() => {
    if (countdownTimerRef.current) {
      clearTimeout(countdownTimerRef.current);
      countdownTimerRef.current = null;
    }
  }, []);
  
  const cleanup = useCallback(() => {
    console.log("Cleanup called");
    stopCountdown();
    if (visualizerFrameRef.current) {
      cancelAnimationFrame(visualizerFrameRef.current);
      visualizerFrameRef.current = null;
    }
    if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
        audioContextRef.current.close();
    }
     audioContextRef.current = null;

    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
        videoRef.current.srcObject = null;
    }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
      try {
        mediaRecorderRef.current.stop();
      } catch (e) {
        console.warn("MediaRecorder already stopped:", e);
      }
    }
    mediaRecorderRef.current = null;
    recordedChunksRef.current = [];
  }, [stopCountdown]);

  const handleClose = useCallback(() => {
    cleanup();
    onClose();
  }, [cleanup, onClose]);

  const handleCancel = useCallback(() => {
    console.log("Capture cancelled by user.");
    isCancelledRef.current = true;
    onCapture(null); // Explicitly signal that capture was cancelled
    handleClose();
  }, [onCapture, handleClose]);

  // Request permissions and set up stream
  useEffect(() => {
    if (!open) {
      cleanup();
      return;
    }
    
    isCancelledRef.current = false; // Reset cancellation flag on open
    
    const initialCountdown = mode === 'video' ? VIDEO_CAPTURE_DURATION_SECONDS 
      : mode === 'voice' ? VOICE_CAPTURE_DURATION_SECONDS
      : PHOTO_CAPTURE_TIMEOUT_SECONDS;
    setCountdown(initialCountdown);

    setHasCameraPermission(null);
    setHasMicPermission(null);

    const getMedia = async () => {
      try {
        const hasVideo = mode === 'photo' || mode === 'video';
        const hasAudio = mode === 'video' || mode === 'voice';
        
        const stream = await navigator.mediaDevices.getUserMedia({
            video: hasVideo,
            audio: hasAudio 
        });

        if (isCancelledRef.current) {
            stream.getTracks().forEach(track => track.stop());
            return;
        };
        streamRef.current = stream;

        if (hasVideo) setHasCameraPermission(true);
        if (hasAudio) setHasMicPermission(true);

        if (hasVideo && videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.onloadedmetadata = () => {
            videoRef.current?.play().catch((e) => console.error("Video play failed:", e));
          };
        }

        if (mode === 'video' || mode === 'voice') {
            startRecording(stream);
        }
        
        if (mode === 'voice' && hasAudio) {
            setupAudioVisualizer(stream);
        }
      } catch (error) {
        console.error('Error accessing media device:', error);
        if (mode === 'photo' || mode === 'video') setHasCameraPermission(false);
        if (mode === 'voice' || mode === 'video') setHasMicPermission(false);
        toast({
          variant: 'destructive',
          title: 'Media Access Denied',
          description: 'Please enable camera and/or microphone permissions in your browser settings.',
        });
        handleCancel(); // Automatically cancel if permissions are denied
      }
    };

    getMedia();

    return () => {
      // This cleanup runs when the component unmounts, or `open` becomes false
      cleanup();
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);
  
  // Countdown timer effect
  useEffect(() => {
    if (!open) return;

    const hasCamera = hasCameraPermission !== false && hasCameraPermission !== null;
    const hasMic = hasMicPermission !== false && hasMicPermission !== null;

    const hasRequiredPermission = (mode === 'photo' || mode === 'video') ? hasCamera : hasMic;

    if (hasRequiredPermission) {
      if (countdown <= 0) {
        stopCountdown();
        if (mode === 'video' || mode === 'voice') {
          stopAndProcessRecording();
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
  }, [open, countdown, hasCameraPermission, hasMicPermission, mode, handleCancel, toast, stopCountdown]);


  const setupAudioVisualizer = (stream: MediaStream) => {
    if (!audioVisualizerRef.current) return;
    const audioContext = new (window.AudioContext || window.webkitAudioContext)();
    audioContextRef.current = audioContext;

    const analyser = audioContext.createAnalyser();
    analyserRef.current = analyser;

    const source = audioContext.createMediaStreamSource(stream);
    source.connect(analyser);

    analyser.fftSize = 256;
    const bufferLength = analyser.frequencyBinCount;
    const dataArray = new Uint8Array(bufferLength);
    const canvas = audioVisualizerRef.current;
    const canvasCtx = canvas.getContext('2d');
    
    const primaryColorHsl = getComputedStyle(document.documentElement).getPropertyValue('--primary').trim();
    const [h, s] = primaryColorHsl.split(' ').map(parseFloat);

    const draw = () => {
        if (!analyserRef.current || !canvasCtx || !audioVisualizerRef.current) return;
        visualizerFrameRef.current = requestAnimationFrame(draw);
        analyserRef.current.getByteFrequencyData(dataArray);

        canvasCtx.fillStyle = 'hsl(var(--background))';
        canvasCtx.fillRect(0, 0, canvas.width, canvas.height);
        
        const barWidth = (canvas.width / (bufferLength * 0.7)); 
        let barHeight;
        let x = 0;
        
        const startIndex = Math.floor(bufferLength * 0.1);
        const endIndex = Math.floor(bufferLength * 0.8);

        for(let i = startIndex; i < endIndex; i++) {
            barHeight = dataArray[i];
            
            const lightness = 30 + (barHeight / 255) * 40; // from 30% to 70%
            
            canvasCtx.fillStyle = `hsl(${h}, ${s}%, ${lightness}%)`;
            canvasCtx.fillRect(x, canvas.height - barHeight / 2, barWidth, barHeight / 2);
            
            x += barWidth + 2;
        }
    };
    draw();
  }
  
  const stopAndProcessRecording = () => {
      if (mediaRecorderRef.current && mediaRecorderRef.current.state === "recording") {
          mediaRecorderRef.current.stop();
      }
  }

  const startRecording = (stream: MediaStream) => {
    try {
        mediaRecorderRef.current = new MediaRecorder(stream);
    } catch (e) {
        console.error("Error creating MediaRecorder:", e);
        toast({
            variant: 'destructive',
            title: "Recording Error",
            description: "Could not start recording. Your browser might not support this feature."
        })
        handleCancel();
        return;
    }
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
        console.log("No data recorded.");
        onCapture(null);
        handleClose();
        return;
      }
      
      const mimeType = mode === 'video' ? 'video/webm' : 'audio/webm';
      const blob = new Blob(recordedChunksRef.current, { type: mimeType });
      recordedChunksRef.current = [];
      const reader = new FileReader();
      reader.readAsDataURL(blob);
      
      reader.onloadend = () => {
        const base64Data = reader.result as string;
        onCapture(base64Data);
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
    if (mode === 'video' || mode === 'voice') {
        if (countdown > 0) return `RECORDING...`;
        return 'PROCESSING...';
    }
    return `PHOTO MODE`;
  }
  
  const getDescription = () => {
      if (mode === 'video') return `This will begin a ${VIDEO_CAPTURE_DURATION_SECONDS}-second video recording for threats and resources.`;
      if (mode === 'voice') return `This will begin a ${VOICE_CAPTURE_DURATION_SECONDS}-second audio recording. Speak clearly into your device's microphone.`;
      return `The camera will close automatically after ${PHOTO_CAPTURE_TIMEOUT_SECONDS} seconds of inactivity.`;
  }
  
  const getHelperText = () => {
    if (mode === 'video') return "Slowly pan your camera to capture a full panoramic view of your surroundings for the most accurate analysis.";
    if (mode === 'voice') return "Describe your situation, location, resources, and any immediate dangers.";
    return "Capture a clear, steady image of your surroundings or items of interest.";
  }

  const showVideo = mode === 'photo' || mode === 'video';
  const hasStarted = (mode === 'video' && countdown < VIDEO_CAPTURE_DURATION_SECONDS) || (mode === 'voice' && countdown < VOICE_CAPTURE_DURATION_SECONDS);

  const hasPermission = (mode === 'photo' || mode === 'video') ? hasCameraPermission !== false : hasMicPermission !== false;

  return (
    <Dialog open={open} onOpenChange={(isOpen) => !isOpen && handleCancel()}>
      <DialogContent className="max-w-3xl hud-border">
        <DialogHeader>
          <DialogTitle className="font-headline text-2xl text-primary text-glow-primary">{title}</DialogTitle>
          <DialogDescription className="text-muted-foreground">{getDescription()}</DialogDescription>
        </DialogHeader>
        
        <div className="flex flex-col items-center gap-4">
            {showVideo && (
              <div className="relative w-full max-w-md aspect-video rounded-md overflow-hidden mx-auto hud-border border-primary/50">
                  <video ref={videoRef} className="w-full h-full object-cover bg-black" muted playsInline />
                  <canvas ref={canvasRef} className="hidden"></canvas>
              </div>
            )}
             {mode === 'voice' && (
                <div className="relative w-full max-w-md h-24 rounded-md overflow-hidden mx-auto hud-border border-primary/50 bg-black flex items-center justify-center p-2">
                    <canvas ref={audioVisualizerRef} className="w-full h-full" />
                </div>
            )}


            {(mode === 'video' || mode === 'voice') && hasPermission !== false && (
                <div className="font-mono text-7xl text-destructive text-glow-destructive tabular-nums bg-black/50 px-4 py-2 rounded-md">
                    {countdown}
                </div>
            )}
            
            <p className="font-headline text-lg text-primary">{getActionText()}</p>
            
            <div className="flex items-center gap-3 text-foreground/80 bg-black/30 p-3 rounded-lg border border-border max-w-md text-center mx-auto">
                {mode === 'video' && <Move className="h-8 w-8 text-primary flex-shrink-0" />}
                {mode === 'photo' && <Camera className="h-8 w-8 text-primary flex-shrink-0" />}
                {mode === 'voice' && <Mic className="h-8 w-8 text-primary flex-shrink-0" />}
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
            {hasMicPermission === false && (
                <Alert variant="destructive" className="mt-4 max-w-md mx-auto">
                <AlertTitle>Microphone Access Required</AlertTitle>
                <AlertDesc>
                    Please allow microphone access in your browser to use this feature. You may need to refresh the page.
                </AlertDesc>
                </Alert>
            )}
        </div>

        <DialogFooter className="mt-4 flex-row justify-center">
            {mode === 'photo' && (
                <div className="flex w-full justify-center gap-4">
                    <Button variant="outline" onClick={handleCancel} className="w-32 h-12 text-lg">Cancel</Button>
                    <Button onClick={takePhoto} className="w-48 h-12 text-lg" disabled={hasCameraPermission === false}>Take Photo</Button>
                </div>
            )}
            {mode === 'video' && (
                 <Button variant="outline" onClick={handleCancel} className="w-48 h-12 text-lg" disabled={hasCameraPermission === false}>
                    Cancel Scan
                 </Button>
            )}
            {mode === 'voice' && (
                <div className="flex w-full justify-center gap-4">
                    <Button variant="outline" onClick={handleCancel} className="w-32 h-12 text-lg">Cancel</Button>
                    <Button onClick={stopAndProcessRecording} disabled={!hasStarted || hasMicPermission === false} className="w-48 h-12 text-lg">
                       Stop & Save
                    </Button>
                </div>
            )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
