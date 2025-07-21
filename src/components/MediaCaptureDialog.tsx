
'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { Camera, Mic, Video } from 'lucide-react';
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
  hideStopButton?: boolean;
}

export function MediaCaptureDialog({
  mode,
  open,
  onClose,
  onCapture,
  title,
  hideStopButton = false,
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
  const dataArrayRef = useRef<Uint8Array | null>(null);
  const visualizerFrameRef = useRef<number | null>(null);
  const isCancelledRef = useRef(false);

  const hasPermission = (mode === 'photo' || mode === 'video') ? hasCameraPermission : hasMicPermission;

  const stopCountdown = useCallback(() => {
    if (countdownTimerRef.current) {
      clearTimeout(countdownTimerRef.current);
      countdownTimerRef.current = null;
    }
  }, []);
  
  const cleanup = useCallback(() => {
    stopCountdown();
    if (visualizerFrameRef.current) {
      cancelAnimationFrame(visualizerFrameRef.current);
      visualizerFrameRef.current = null;
    }
    if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
        audioContextRef.current.close();
    }
     audioContextRef.current = null;
     analyserRef.current = null;
     dataArrayRef.current = null;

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

  const handleClose = useCallback((captured = false) => {
    isCancelledRef.current = true;
    if (!captured) {
        onCapture(null);
    }
    onClose();
  }, [onClose, onCapture]);


  // Request permissions and set up stream
  useEffect(() => {
    if (!open) {
      cleanup();
      return;
    }
    
    isCancelledRef.current = false;
    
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
        handleClose();
      }
    };

    getMedia();
    return () => {
      cleanup();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);
  
  // Countdown timer effect
  useEffect(() => {
    if (!open || hasPermission === null || hasPermission === false) {
      stopCountdown();
      return;
    }
  
    if (countdown <= 0) {
      stopCountdown();
      if (mode === 'video' || mode === 'voice') {
        stopAndProcessRecording();
      } else if (mode === 'photo') {
        if (!isCancelledRef.current) {
          toast({
            title: 'Photo Canceled',
            description: 'Camera was closed due to inactivity.',
            variant: 'default',
          });
          handleClose();
        }
      }
    } else {
        if (mode !== 'photo') {
            countdownTimerRef.current = setTimeout(() => setCountdown((c) => c - 1), 1000);
        } else {
            // For photo mode, we just have an inactivity timeout, not a visible countdown
            countdownTimerRef.current = setTimeout(() => {
                if (!isCancelledRef.current) {
                     toast({
                        title: 'Photo Canceled',
                        description: 'Camera was closed due to inactivity.',
                        variant: 'default',
                    });
                    handleClose();
                }
            }, PHOTO_CAPTURE_TIMEOUT_SECONDS * 1000);
        }
    }
  
    return () => stopCountdown();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, countdown, hasPermission]);


  const setupAudioVisualizer = (stream: MediaStream) => {
    if (!audioVisualizerRef.current) return;
    const audioContext = new (window.AudioContext || window.webkitAudioContext)();
    audioContextRef.current = audioContext;

    const analyser = audioContext.createAnalyser();
    analyserRef.current = analyser;

    const source = audioContext.createMediaStreamSource(stream);
    source.connect(analyser);

    analyser.fftSize = 512; 
    const bufferLength = analyser.frequencyBinCount;
    dataArrayRef.current = new Uint8Array(bufferLength);
    
    const canvas = audioVisualizerRef.current;
    const canvasCtx = canvas.getContext('2d');
    
    if (!canvasCtx) return;

    const primaryHslRaw = getComputedStyle(document.documentElement).getPropertyValue('--primary').trim();
    const secondaryHslRaw = getComputedStyle(document.documentElement).getPropertyValue('--secondary').trim();
    const primaryColor = `hsl(${primaryHslRaw})`;
    const secondaryColor = `hsl(${secondaryHslRaw})`;

    const draw = () => {
        if (isCancelledRef.current || !analyserRef.current || !canvasCtx || !audioVisualizerRef.current || !dataArrayRef.current) {
            if (visualizerFrameRef.current) cancelAnimationFrame(visualizerFrameRef.current);
            return;
        }

        visualizerFrameRef.current = requestAnimationFrame(draw);
        
        analyserRef.current.getByteFrequencyData(dataArrayRef.current);
        const rawFrequencyData = dataArrayRef.current;

        // --- Start of User-provided logic integration ---
        const barCount = 64;
        let frequencyValues: number[] = [];

        // 1. Logarithmic distribution of frequencies
        for (let i = 0; i < barCount; i++) {
            const minFreq = 20;
            const maxFreq = 20000;
            const logMin = Math.log10(minFreq);
            const logMax = Math.log10(maxFreq);
            
            const logFreq = logMin + (i / barCount) * (logMax - logMin);
            const frequency = Math.pow(10, logFreq);
            
            const nyquist = audioContext.sampleRate / 2;
            const fftIndex = Math.round((frequency / nyquist) * (analyserRef.current.frequencyBinCount));
            const safeIndex = Math.min(fftIndex, analyserRef.current.frequencyBinCount - 1);
            
            let value = rawFrequencyData[safeIndex] || 0;

            // 2. Enhance high frequencies for voice
            const frequencyBoost = 1 + (i / barCount) * 2;
            value = Math.min(255, value * frequencyBoost);
            
            // 3. Smooth for a more natural look
            const smoothFactor = Math.sin((i / barCount) * Math.PI) * 0.3 + 0.7;
            value *= smoothFactor;

            // Apply a noise gate
            if (value < 10) value = 0;

            frequencyValues.push(value);
        }

        // 4. Add artificial harmonics based on bass/mid energy
        const bassEnergy = frequencyValues.slice(0, 8).reduce((a, b) => a + b, 0) / 8;
        const midEnergy = frequencyValues.slice(8, 24).reduce((a, b) => a + b, 0) / 16;
        
        for (let i = 32; i < barCount; i++) {
            const harmonicBoost = (bassEnergy / 256) * Math.sin(i * 0.3 + Date.now() / 200) * 30;
            const midBoost = (midEnergy / 256) * Math.cos(i * 0.2 + Date.now() / 300) * 20;
            frequencyValues[i] = Math.max(frequencyValues[i] || 0, harmonicBoost + midBoost);
        }

        // 5. Normalize data to fit the screen (this is the key fix)
        const maxValue = Math.max(...frequencyValues);
        if (maxValue > 0) {
            frequencyValues = frequencyValues.map(v => (v / maxValue) * 255);
        }
        
        // --- Drawing logic ---
        const canvas = audioVisualizerRef.current;
        const ctx = canvasCtx;
        
        ctx.fillStyle = 'rgba(0, 0, 0, 0.9)';
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        ctx.strokeStyle = `hsla(${primaryHslRaw} / 0.15)`;
        ctx.lineWidth = 1;
        
        const gridLines = 10;
        for (let i = 0; i <= gridLines; i++) {
            const y = (canvas.height / gridLines) * i;
            ctx.beginPath();
            ctx.moveTo(0, y);
            ctx.lineTo(canvas.width, y);
            ctx.stroke();
        }
        
        const barWidth = canvas.width / barCount;
        const barSpacing = barWidth * 0.1;
        const actualBarWidth = barWidth - barSpacing;

        for (let i = 0; i < barCount; i++) {
            const value = frequencyValues[i] || 0;
            // The height is now based on normalized value, preventing overflow
            const barHeight = (value / 255) * canvas.height; 
            
            const x = i * barWidth + barSpacing / 2;
            const y = canvas.height - barHeight;

            const gradient = ctx.createLinearGradient(x, canvas.height, x, y);

            if (i < barCount / 3) {
                gradient.addColorStop(0, secondaryColor);
                gradient.addColorStop(0.7, primaryColor);
                gradient.addColorStop(1, 'hsla(0, 100%, 100%, 0.53)');
            } else if (i < 2 * barCount / 3) {
                gradient.addColorStop(0, primaryColor);
                gradient.addColorStop(0.5, secondaryColor);
                gradient.addColorStop(1, 'hsla(0, 100%, 100%, 0.4)');
            } else {
                gradient.addColorStop(0, 'hsl(0, 100%, 100%)');
                gradient.addColorStop(0.3, primaryColor);
                gradient.addColorStop(1, `hsla(${secondaryHslRaw} / 0.27)`);
            }
            
            ctx.fillStyle = gradient;
            ctx.fillRect(x, y, actualBarWidth, barHeight);

            if (barHeight > 10) {
                const peakHeight = 2;
                ctx.fillStyle = '#ffffff';
                ctx.fillRect(x, y - peakHeight - 1, actualBarWidth, peakHeight);
            }
        }
        // --- End of User-provided logic integration ---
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
        const mimeType = mode === 'video' ? 'video/webm' : 'audio/webm';
        if (!MediaRecorder.isTypeSupported(mimeType)) {
          console.warn(`${mimeType} not supported, falling back to default`);
        }
        mediaRecorderRef.current = new MediaRecorder(stream, { mimeType: MediaRecorder.isTypeSupported(mimeType) ? mimeType : undefined });
    } catch (e) {
        console.error("Error creating MediaRecorder:", e);
        toast({
            variant: 'destructive',
            title: "Recording Error",
            description: "Could not start recording. Your browser might not support this feature."
        })
        handleClose();
        return;
    }
    recordedChunksRef.current = [];

    mediaRecorderRef.current.ondataavailable = (event) => {
      if (event.data.size > 0) {
        recordedChunksRef.current.push(event.data);
      }
    };

    mediaRecorderRef.current.onstop = () => {
      if (isCancelledRef.current || recordedChunksRef.current.length === 0) {
        onCapture(null);
        handleClose(true);
        return;
      }
      
      const mimeType = mode === 'video' ? 'video/webm' : 'audio/webm';
      const blob = new Blob(recordedChunksRef.current, { type: mimeType });
      recordedChunksRef.current = [];
      const reader = new FileReader();
      
      reader.onloadend = () => {
        const base64Data = reader.result as string;
        onCapture(base64Data);
        handleClose(true);
      };
      
      reader.onerror = () => {
        onCapture(null);
        handleClose(true);
      }

      reader.readAsDataURL(blob);
    };

    mediaRecorderRef.current.start();
  };

  const takePhoto = () => {
    isCancelledRef.current = true; // Prevents inactivity timeout from firing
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
        handleClose(true);
      } else {
        onCapture(null);
        handleClose(true);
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

  return (
    <Dialog open={open} onOpenChange={(isOpen) => { if (!isOpen) handleClose(); }}>
      <DialogContent className="max-w-3xl hud-border">
        <DialogHeader>
          <DialogTitle className="font-headline text-2xl text-primary text-glow-primary">{title}</DialogTitle>
          <DialogDescription className="text-muted-foreground">{getDescription()}</DialogDescription>
        </DialogHeader>
        
        <div className="flex flex-col items-center gap-4">
            {showVideo && (
              <div className="relative w-full max-w-xl aspect-video rounded-md overflow-hidden mx-auto hud-border border-primary/50">
                  <video ref={videoRef} className="w-full h-full object-cover bg-black" muted playsInline />
                  <canvas ref={canvasRef} className="hidden"></canvas>
              </div>
            )}
             {mode === 'voice' && (
                <div className="relative w-full max-w-xl h-40 rounded-md overflow-hidden mx-auto hud-border border-primary/50 bg-black flex items-center justify-center p-2">
                    <canvas ref={audioVisualizerRef} className="w-full h-full" width="500" height="150"/>
                </div>
            )}


            {(mode === 'video' || mode === 'voice') && hasPermission !== false && (
                <div className="font-mono text-7xl text-destructive text-glow-destructive tabular-nums bg-black/50 px-4 py-2 rounded-md">
                    {countdown}
                </div>
            )}
            
            <p className="font-headline text-lg text-primary">{getActionText()}</p>
            
            <div className="flex items-center gap-3 text-foreground/80 bg-black/30 p-3 rounded-lg border border-border max-w-xl text-center mx-auto">
                {mode === 'video' && <Video className="h-8 w-8 text-primary flex-shrink-0" />}
                {mode === 'photo' && <Camera className="h-8 w-8 text-primary flex-shrink-0" />}
                {mode === 'voice' && <Mic className="h-8 w-8 text-primary flex-shrink-0" />}
                <p className="text-sm">{getHelperText()}</p>
            </div>

            {hasCameraPermission === false && (
                <Alert variant="destructive" className="mt-4 max-w-xl mx-auto">
                <AlertTitle>Camera Access Required</AlertTitle>
                <AlertDesc>
                    Please allow camera access in your browser to use this feature. You may need to refresh the page.
                </AlertDesc>
                </Alert>
            )}
            {hasMicPermission === false && (
                <Alert variant="destructive" className="mt-4 max-w-xl mx-auto">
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
                    <Button variant="outline" onClick={() => handleClose()} className="w-32 h-12 text-lg">Cancel</Button>
                    <Button onClick={takePhoto} className="w-48 h-12 text-lg" disabled={!hasPermission}>Take Photo</Button>
                </div>
            )}
            {(mode === 'video') && (
                 <div className="flex w-full justify-center gap-4">
                    <Button variant="outline" onClick={() => handleClose()} className="w-48 h-12 text-lg" disabled={!hasPermission}>
                        Cancel Scan
                    </Button>
                    {!hideStopButton && (
                      <Button onClick={stopAndProcessRecording} disabled={!hasStarted || !hasPermission} className="w-48 h-12 text-lg">
                        Stop & Save
                      </Button>
                    )}
                </div>
            )}
            {(mode === 'voice') && (
                 <div className="flex w-full justify-center gap-4">
                    <Button variant="outline" onClick={() => handleClose()} className="w-48 h-12 text-lg" disabled={!hasPermission}>
                        Cancel
                    </Button>
                     <Button onClick={stopAndProcessRecording} disabled={!hasStarted || !hasPermission} className="w-48 h-12 text-lg">
                        Stop & Save
                      </Button>
                </div>
            )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
