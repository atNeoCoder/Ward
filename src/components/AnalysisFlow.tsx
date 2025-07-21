'use client';

import { useState, useRef, useEffect } from 'react';
import type { SurvivalReportInput, SurvivalReportOutput } from '@/ai/flows/generate-survival-report';
import { generateSurvivalReport } from '@/ai/flows/generate-survival-report';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { Camera, FileText, Loader2, Mic, BotMessageSquare, Upload, Trash2, Video } from 'lucide-react';
import type { DataItem } from './Feed';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from './ui/dialog';
import Image from 'next/image';

interface AnalysisFlowProps {
  dataItems: DataItem[];
  setDataItems: React.Dispatch<React.SetStateAction<DataItem[]>>;
  addDataItem: (item: Omit<DataItem, 'id'>) => void;
  isOnline: boolean;
  scrollToTop: () => void;
}

export function AnalysisFlow({ dataItems, setDataItems, addDataItem, isOnline, scrollToTop }: AnalysisFlowProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [currentText, setCurrentText] = useState('');
  const [isCameraOpen, setIsCameraOpen] = useState(false);
  const [isViewerOpen, setIsViewerOpen] = useState(false);
  const [viewingItem, setViewingItem] = useState<DataItem | null>(null);
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    let stream: MediaStream | null = null;
    if (isCameraOpen) {
      const getCameraPermission = async () => {
        try {
          stream = await navigator.mediaDevices.getUserMedia({ video: true });
          if (videoRef.current) {
            videoRef.current.srcObject = stream;
            videoRef.current.play();
          }
        } catch (error) {
          console.error('Error accessing camera:', error);
          toast({
            variant: 'destructive',
            title: 'Camera Access Denied',
            description: 'Please enable camera permissions in your browser settings.',
          });
          setIsCameraOpen(false);
        }
      };
      getCameraPermission();
    }
    
    return () => {
        if(videoRef.current && videoRef.current.srcObject) {
            const stream = videoRef.current.srcObject as MediaStream;
            stream.getTracks().forEach(track => track.stop());
            videoRef.current.srcObject = null;
        }
    }
  }, [isCameraOpen, toast]);

  const handleAddItem = (type: DataItem['type'], content: string, name?: string) => {
    if (type === 'text' && !content.trim()) return;
    const newItem: Omit<DataItem, 'id'> = { type, content, name };
    addDataItem(newItem);
    if (type === 'text' || type === 'voice') {
      setCurrentText('');
    }
  };
  
  const handleViewItem = (item: DataItem) => {
    if (item.type === 'photo' || item.type === 'video') {
      setViewingItem(item);
      setIsViewerOpen(true);
    }
  };

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (e) => {
        const dataUri = e.target?.result as string;
        handleAddItem('photo', dataUri, file.name);
      };
      reader.readAsDataURL(file);
    }
     // Reset file input to allow selecting the same file again
    if(event.target) {
        event.target.value = '';
    }
  };
  
  const takePhoto = () => {
    if (videoRef.current && canvasRef.current) {
        const video = videoRef.current;
        const canvas = canvasRef.current;
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        const context = canvas.getContext('2d');
        if(context) {
            context.drawImage(video, 0, 0, video.videoWidth, video.videoHeight);
            const dataUri = canvas.toDataURL('image/jpeg');
            handleAddItem('photo', dataUri, `Snapshot - ${new Date().toLocaleString()}`);
            setIsCameraOpen(false);
        }
    }
  }

  const removeItem = (id: string) => {
    setDataItems(prevItems => prevItems.filter(item => item.id !== id));
  };


  const handleAnalyze = async () => {
    const collectedData = dataItems.filter(item => ['photo', 'video', 'text', 'voice'].includes(item.type));

    if (collectedData.length === 0) {
      toast({
        title: 'No Data',
        description: 'Please add at least one piece of information to analyze.',
        variant: 'destructive',
      });
      return;
    }

    setIsLoading(true);

    const input: SurvivalReportInput = {
      photoDataUris: dataItems.filter(d => d.type === 'photo').map(d => d.content),
      videoDataUris: dataItems.filter(d => d.type === 'video').map(d => d.content),
      voiceMemos: dataItems.filter(d => d.type === 'voice').map(d => d.content),
      textDescriptions: dataItems.filter(d => d.type === 'text').map(d => d.content),
    };

    try {
      const analysisResult = await generateSurvivalReport(input, isOnline);
      const resultItem: Omit<DataItem, 'id'> = {
        type: 'result',
        content: 'Survival Analysis Complete',
        resultData: analysisResult,
      };
      addDataItem(resultItem);
      scrollToTop(); // Scroll to top after adding result
    } catch (error) {
      console.error('Analysis failed:', error);
      toast({
        title: 'Analysis Failed',
        description: 'Could not generate survival report. Please try again.',
        variant: 'destructive',
      });
    } finally {
        setIsLoading(false);
    }
  };
  
  const analysisResults = dataItems.filter(item => item.type === 'result');
  const collectedDataForDisplay = dataItems.filter(item => ['photo', 'video', 'text', 'voice'].includes(item.type));


  return (
    <div className="space-y-4 animate-in fade-in">
        {analysisResults.length > 0 && (
            <div className="space-y-4">
                {analysisResults.map(resultItem => {
                    const result = resultItem.resultData as SurvivalReportOutput;
                    return (
                        <Card key={resultItem.id} className="bg-transparent border-primary/50 hud-border">
                             <CardHeader className="flex flex-row items-start gap-4">
                                <BotMessageSquare className="h-10 w-10 text-primary text-glow-primary mt-1 flex-shrink-0" />
                                <div className="flex-grow">
                                    <CardTitle className="font-headline text-3xl text-primary text-glow-primary">Survival Analysis</CardTitle>
                                    <CardDescription className="text-muted-foreground">AI-generated assessment. Using model: {isOnline ? 'Gemini' : 'Gemma'}</CardDescription>
                                </div>
                                <Button variant="ghost" size="icon" className="h-8 w-8 flex-shrink-0" onClick={() => removeItem(resultItem.id)}>
                                    <Trash2 className="h-4 w-4 text-destructive" />
                                </Button>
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
                            </CardContent>
                        </Card>
                    )
                })}
            </div>
        )}

      <h2 className="font-headline text-3xl text-primary text-glow-primary pt-6">Data Collection</h2>
      <p className="text-muted-foreground">Add photos, videos, voice memos, and text descriptions of your surroundings for analysis.</p>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card className="bg-transparent hud-border">
          <CardHeader>
            <CardTitle className="font-headline text-xl flex items-center gap-2 text-accent text-glow-accent"><FileText /> Add Text or Voice Memo</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            <Textarea
              placeholder="Type description or transcribed voice memo..."
              value={currentText}
              onChange={(e) => setCurrentText(e.target.value)}
              className="bg-input border-primary/50 min-h-[100px]"
            />
            <div className="flex gap-2">
              <Button onClick={() => handleAddItem('text', currentText, 'Text Note')} className="flex-1" disabled={!currentText.trim()}><FileText className="mr-2"/> Add Text</Button>
              <Button disabled={true} title="Voice transcription coming soon" className="flex-1"><Mic className="mr-2"/> Add Voice</Button>
            </div>
          </CardContent>
        </Card>
        <Card className="bg-transparent hud-border">
          <CardHeader>
            <CardTitle className="font-headline text-xl flex items-center gap-2 text-accent text-glow-accent"><Camera /> Add Photo</CardTitle>
             <CardDescription className="text-muted-foreground">Take a new photo or upload an existing one.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            <Button onClick={() => setIsCameraOpen(true)} className="w-full">
              <Camera className="mr-2" /> Take Photo
            </Button>
            <Button onClick={() => fileInputRef.current?.click()} className="w-full">
              <Upload className="mr-2" /> Upload from Disk
            </Button>
            <input type="file" ref={fileInputRef} onChange={handleFileChange} accept="image/*" className="hidden" />
          </CardContent>
        </Card>
      </div>

      <Dialog open={isCameraOpen} onOpenChange={setIsCameraOpen}>
        <DialogContent className="max-w-3xl hud-border">
            <DialogHeader>
                <DialogTitle className="font-headline text-2xl text-primary text-glow-primary">Camera</DialogTitle>
            </DialogHeader>
            <div className='relative'>
                <video ref={videoRef} className="w-full aspect-video rounded-md bg-black" autoPlay muted playsInline />
                <canvas ref={canvasRef} className="hidden"></canvas>
            </div>
            <DialogFooter>
                <Button variant="outline" onClick={() => setIsCameraOpen(false)}>Cancel</Button>
                <Button onClick={takePhoto}>Take Photo</Button>
            </DialogFooter>
        </DialogContent>
      </Dialog>
      
       <Dialog open={isViewerOpen} onOpenChange={setIsViewerOpen}>
        <DialogContent className="max-w-4xl w-full hud-border">
          <DialogHeader>
            <DialogTitle className="font-headline text-2xl text-primary text-glow-primary">{viewingItem?.name || 'Artifact Viewer'}</DialogTitle>
          </DialogHeader>
          <div className="mt-4 max-h-[80vh] overflow-auto">
            {viewingItem?.type === 'photo' && (
              <Image src={viewingItem.content} alt={viewingItem.name || 'Photo'} width={1920} height={1080} className="rounded-md w-full h-auto object-contain" />
            )}
            {viewingItem?.type === 'video' && (
              <video src={viewingItem.content} controls autoPlay className="w-full rounded-md" />
            )}
          </div>
        </DialogContent>
      </Dialog>


      <Card className="bg-transparent hud-border">
        <CardHeader>
          <CardTitle className="font-headline text-xl text-primary text-glow-primary">Collected Data</CardTitle>
          <CardDescription>{collectedDataForDisplay.length} item(s) ready for analysis.</CardDescription>
        </CardHeader>
        <CardContent>
          {collectedDataForDisplay.length > 0 ? (
            <ul className="space-y-3 max-h-60 overflow-y-auto pr-2">
              {collectedDataForDisplay.map((item) => (
                <li key={item.id} className="flex items-start gap-3 bg-input/70 p-2 rounded-md group">
                   <button
                    className="flex-shrink-0 h-12 w-16 bg-black rounded-sm flex items-center justify-center cursor-pointer hover:opacity-80 transition-opacity"
                    onClick={() => handleViewItem(item)}
                    disabled={item.type === 'text' || item.type === 'voice'}
                    aria-label={`View ${item.name || item.type}`}
                  >
                    {item.type === 'photo' && <Image src={item.content} alt={item.name || 'Photo preview'} width={64} height={48} className="object-cover h-12 w-16 rounded-sm" />}
                    {item.type === 'video' && <Video className="h-6 w-6 text-accent" />}
                    {(item.type === 'voice' || item.type === 'text') && <FileText className="h-6 w-6 text-accent" />}
                  </button>
                  <div className="flex-1 min-w-0">
                    <p className="truncate font-semibold text-sm">{item.name || 'Data Item'}</p>
                    {item.type === 'text' && <p className="text-xs text-muted-foreground truncate">{item.content}</p>}
                  </div>
                  <Button variant="ghost" size="icon" className="h-6 w-6 opacity-50 group-hover:opacity-100 flex-shrink-0" onClick={() => removeItem(item.id)}>
                    <Trash2 className="h-4 w-4 text-destructive" />
                  </Button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-muted-foreground text-center py-4">No data added yet.</p>
          )}
        </CardContent>
      </Card>
      
      <Button onClick={handleAnalyze} size="lg" className="w-full font-headline text-xl" disabled={collectedDataForDisplay.length === 0 || isLoading}>
        {isLoading ? <Loader2 className="animate-spin" /> : 'Analyze Collected Data'}
      </Button>
    </div>
  );
}
