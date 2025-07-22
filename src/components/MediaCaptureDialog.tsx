
'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { Camera, Mic, Video, RefreshCw } from 'lucide-react';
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
  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');
  const [canSwitchCamera, setCanSwitchCamera] = useState(false);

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
  const prevFrequencyDataRef = useRef<number[]>([]);

  const hasPermission = (mode === 'photo' || mode === 'video') ? hasCameraPermission : hasMicPermission;

  const stopCountdown = useCallback(() => {
    if (countdownTimerRef.current) {
      clearTimeout(countdownTimerRef.current);
      countdownTimerRef.current = null;
    }
  }, []);
  
  const cleanup = useCallback((isSwitching = false) => {
    stopCountdown();
    if (visualizerFrameRef.current) {
      cancelAnimationFrame(visualizerFrameRef.current);
      visualizerFrameRef.current = null;
    }

    if (!isSwitching) {
        if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
            audioContextRef.current.close();
        }
        audioContextRef.current = null;
        analyserRef.current = null;
        dataArrayRef.current = null;
        prevFrequencyDataRef.current = [];
    }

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

  const getMedia = useCallback(async (isSwitching = false) => {
    cleanup(isSwitching);
    isCancelledRef.current = false;
    
    try {
        const hasVideo = mode === 'photo' || mode === 'video';
        const hasAudio = mode === 'video' || mode === 'voice';

        let videoConstraints: MediaTrackConstraints | boolean = hasVideo ? { facingMode } : false;

        if(hasVideo) {
            // First, try with the preferred facing mode.
            try {
                const stream = await navigator.mediaDevices.getUserMedia({
                    video: { facingMode: { exact: facingMode } },
                    audio: hasAudio 
                });
                streamRef.current = stream;
            } catch (err) {
                console.warn(`Could not get exact facingMode ${facingMode}, trying without exact.`);
                 // If exact fails, try without it (for devices that don't support `exact`).
                try {
                    const stream = await navigator.mediaDevices.getUserMedia({
                        video: { facingMode: facingMode },
                        audio: hasAudio 
                    });
                    streamRef.current = stream;
                } catch (fallbackErr) {
                     // If that also fails, try with any video device
                    console.warn(`Could not get facingMode ${facingMode}, trying with any video.`);
                    const stream = await navigator.mediaDevices.getUserMedia({
                        video: true,
                        audio: hasAudio 
                    });
                    streamRef.current = stream;
                }
            }
        } else {
            const stream = await navigator.mediaDevices.getUserMedia({
                video: false,
                audio: hasAudio 
            });
            streamRef.current = stream;
        }


      if (isCancelledRef.current || !streamRef.current) {
          streamRef.current?.getTracks().forEach(track => track.stop());
          return;
      };

      if (hasVideo) setHasCameraPermission(true);
      if (hasAudio) setHasMicPermission(true);

      if (hasVideo && videoRef.current) {
        videoRef.current.srcObject = streamRef.current;
        videoRef.current.onloadedmetadata = () => {
          videoRef.current?.play().catch((e) => console.error("Video play failed:", e));
        };
      }

      if ((mode === 'video' || mode === 'voice') && !isSwitching) {
          startRecording(streamRef.current);
      }
      
      if (mode === 'voice' && hasAudio && !isSwitching) {
          setupAudioVisualizer(streamRef.current);
      }
    } catch (error) {
      console.error('Error accessing media device:', error);
      if (mode === 'photo' || mode === 'video') setHasCameraPermission(false);
      if (mode === 'voice' || mode === 'video') setHasMicPermission(false);
      if (!isSwitching) {
          toast({
            variant: 'destructive',
            title: 'Media Access Denied',
            description: 'Could not access the required media device. Please check permissions.',
          });
          handleClose();
      }
    }
  }, [cleanup, facingMode, handleClose, mode, toast]);

  const toggleCamera = () => {
    setFacingMode(prev => prev === 'user' ? 'environment' : 'user');
  };
  
  useEffect(() => {
    if (open) {
      isCancelledRef.current = false;
      const initialCountdown = mode === 'video' ? VIDEO_CAPTURE_DURATION_SECONDS 
          : mode === 'voice' ? VOICE_CAPTURE_DURATION_SECONDS
          : PHOTO_CAPTURE_TIMEOUT_SECONDS;
      setCountdown(initialCountdown);
      getMedia(false);
    } else {
      cleanup();
    }

    return () => {
      cleanup();
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  useEffect(() => {
    if(open && hasPermission) {
        getMedia(true);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [facingMode]);

  // Check for camera switching capability
  useEffect(() => {
    navigator.mediaDevices.enumerateDevices().then(devices => {
        const videoInputs = devices.filter(d => d.kind === 'videoinput');
        setCanSwitchCamera(videoInputs.length > 1);
    });
  }, []);

  // Countdown timer effect
  useEffect(() => {
    if (!open || !hasPermission) {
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
    prevFrequencyDataRef.current = new Array(64).fill(0);
    
    const canvas = audioVisualizerRef.current;
    const canvasCtx = canvas.getContext('2d');
    
    if (!canvasCtx) return;

    const primaryHslRaw = getComputedStyle(document.documentElement).getPropertyValue('--primary').trim();
    const secondaryHslRaw = getComputedStyle(document.documentElement).getPropertyValue('--secondary').trim();
    const primaryColor = `hsl(${primaryHslRaw})`;
    const secondaryColor = `hsl(${secondaryHslRaw})`;
    const gridColor = `hsla(${primaryHslRaw} / 0.15)`;

    const draw = () => {
      if (isCancelledRef.current || !analyserRef.current || !canvasCtx || !audioVisualizerRef.current || !dataArrayRef.current) {
        if (visualizerFrameRef.current) cancelAnimationFrame(visualizerFrameRef.current);
        return;
      }
    
      visualizerFrameRef.current = requestAnimationFrame(draw);
      
      const rawFrequencyData = dataArrayRef.current;
      analyserRef.current.getByteFrequencyData(rawFrequencyData);

      const canvas = audioVisualizerRef.current;
      const ctx = canvasCtx;
    
      ctx.fillStyle = 'rgba(0, 0, 0, 0.9)';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    
      ctx.strokeStyle = gridColor;
      ctx.lineWidth = 1;
      const gridLines = 10;
      for (let i = 0; i <= gridLines; i++) {
        const y = (canvas.height / gridLines) * i;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(canvas.width, y);
        ctx.stroke();
      }
    
      const barCount = 64;
      const barWidth = canvas.width / barCount;
      const barSpacing = barWidth * 0.1;
      const actualBarWidth = barWidth - barSpacing;

      let frequencyValues: number[] = [];
      const smoothingFactor = 0.8;
      
      // 1. Logarithmic distribution
      for (let i = 0; i < barCount; i++) {
          const minFreq = 20;
          const maxFreq = 20000;
          const logMin = Math.log10(minFreq);
          const logMax = Math.log10(maxFreq);
          const logFreq = logMin + (i / barCount) * (logMax - logMin);
          const frequency = Math.pow(10, logFreq);

          const fftIndex = Math.round((frequency / (audioContext.sampleRate / 2)) * (analyserRef.current.frequencyBinCount));
          const safeIndex = Math.min(fftIndex, analyserRef.current.frequencyBinCount - 1);

          let value = rawFrequencyData[safeIndex] || 0;
          
          // Apply a noise gate
          if (value < 10) value = 0;
          
          // Simple non-linear boost to make higher freqs more visible
          const boost = 1 + (i/barCount);
          value *= boost;

          frequencyValues.push(value);
      }

      // 2. Smooth over time
      const smoothedValues = frequencyValues.map((value, i) => {
        const prevValue = prevFrequencyDataRef.current[i] || 0;
        return prevValue * smoothingFactor + value * (1 - smoothingFactor);
      });
      prevFrequencyDataRef.current = smoothedValues;

      // 3. Normalize based on the current frame's max value
      const maxValue = Math.max(...smoothedValues);
      
      for (let i = 0; i < barCount; i++) {
          const value = smoothedValues[i] || 0;
          let normalizedHeight = (maxValue > 0) ? (value / maxValue) * canvas.height : 0;
          // Safety clamp to prevent bars from ever exceeding canvas height
          normalizedHeight = Math.min(normalizedHeight, canvas.height);

          const x = i * barWidth + barSpacing / 2;
          const y = canvas.height - normalizedHeight;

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
            gradient.addColorStop(0, '#ffffff');
            gradient.addColorStop(0.3, primaryColor);
            gradient.addColorStop(1, `hsla(${secondaryHslRaw} / 0.27)`);
          }
          
          ctx.fillStyle = gradient;
          ctx.fillRect(x, y, actualBarWidth, normalizedHeight);
    
          if (normalizedHeight > 10) {
            const peakHeight = 2;
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(x, y - peakHeight - 1, actualBarWidth, peakHeight);
          }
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
              <div className="relative w-full max-w-xl aspect-video rounded-md overflow-hidden mx-auto hud-border border-primary/50 bg-black">
                  <video ref={videoRef} className="w-full h-full object-cover" muted playsInline />
                  <canvas ref={canvasRef} className="hidden"></canvas>
                   {canSwitchCamera && (
                    <Button 
                      onClick={toggleCamera} 
                      variant="ghost" 
                      size="icon" 
                      className="absolute bottom-2 right-2 bg-black/50 text-white hover:bg-black/70 hover:text-white"
                      aria-label="Switch camera"
                    >
                      <RefreshCw className="h-6 w-6" />
                    </Button>
                  )}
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
            {(mode === 'video') && !hideStopButton && (
                 <div className="flex w-full justify-center gap-4">
                    <Button variant="outline" onClick={() => handleClose()} className="w-48 h-12 text-lg" disabled={!hasPermission}>
                        Cancel Scan
                    </Button>
                      <Button onClick={stopAndProcessRecording} disabled={!hasStarted || !hasPermission} className="w-48 h-12 text-lg">
                        Stop & Save
                      </Button>
                </div>
            )}
             {(mode === 'video') && hideStopButton && (
                 <div className="flex w-full justify-center gap-4">
                    <Button variant="outline" onClick={() => handleClose()} className="w-48 h-12 text-lg" disabled={!hasPermission}>
                        Cancel Scan
                    </Button>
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
