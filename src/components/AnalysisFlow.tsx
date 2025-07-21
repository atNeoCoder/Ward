
'use client';

import { useState, useRef } from 'react';
import type { SurvivalReportInput, SurvivalReportOutput } from '@/ai/schemas';
import { generateSurvivalReport } from '@/ai/flows/generate-survival-report';
import { sendDistressSignal } from '@/services/rescue';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { Camera, FileText, Loader2, Mic, BotMessageSquare, Upload, Video, Trash2, AlertTriangle, Wifi, Music, Siren, Eye } from 'lucide-react';
import type { DataItem } from './Feed';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from './ui/dialog';
import Image from 'next/image';
import { MediaCaptureDialog } from './MediaCaptureDialog';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from './ui/alert-dialog';
import { ScrollArea } from './ui/scroll-area';
import { Alert, AlertDescription as AlertDesc, AlertTitle as AlertTitleUi } from './ui/alert';


interface AnalysisFlowProps {
  dataItems: DataItem[];
  addDataItem: (item: Omit<DataItem, 'id' | 'timestamp'>) => void;
  deleteDataItem: (id: string) => void;
  isOnline: boolean;
  setLoading: (isLoading: boolean) => void;
  isLoading: boolean;
}

export function AnalysisFlow({ dataItems, addDataItem, deleteDataItem, isOnline, setLoading, isLoading }: AnalysisFlowProps) {
  const [currentText, setCurrentText] = useState('');
  const [isCameraOpen, setIsCameraOpen] = useState(false);
  const [isVideoOpen, setIsVideoOpen] = useState(false);
  const [isMicOpen, setIsMicOpen] = useState(false);
  const [isViewerOpen, setIsViewerOpen] = useState(false);
  const [viewingItem, setViewingItem] = useState<DataItem | null>(null);
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleAddItem = (type: DataItem['type'], content: string, name?: string) => {
    if (type === 'text' && !content.trim()) return;
    const newItem: Omit<DataItem, 'id' | 'timestamp'> = { type, content, name };
    addDataItem(newItem);
    if (type === 'text') {
      setCurrentText('');
    }
  };
  
  const handleViewItem = (item: DataItem) => {
    if (['photo', 'video', 'text', 'voice', 'result'].includes(item.type)) {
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
     if(event.target) {
        event.target.value = '';
    }
  };
  
  const handlePhotoCaptured = (photoDataUri: string | null) => {
    setIsCameraOpen(false);
    if(photoDataUri) {
      handleAddItem('photo', photoDataUri, `Snapshot - ${new Date().toLocaleString()}`);
    }
  }

  const handleVideoCaptured = (videoDataUri: string | null) => {
    setIsVideoOpen(false);
    if(videoDataUri) {
        handleAddItem('video', videoDataUri, `Video Log - ${new Date().toLocaleString()}`);
    }
  }

  const handleVoiceCaptured = (voiceDataUri: string | null) => {
    setIsMicOpen(false);
    if (voiceDataUri) {
       handleAddItem('voice', voiceDataUri, `Voice Memo - ${new Date().toLocaleString()}`);
    }
  };

  const handleSendArtifact = async (item: DataItem) => {
    setLoading(true);
    let textDescription: string | undefined = undefined;

    if (item.type === 'text') {
        textDescription = item.content;
    } else if (item.type === 'result') {
        const result = item.resultData as SurvivalReportOutput;
        textDescription = `SURVIVAL ANALYSIS REPORT:\n\nResource Forecasts:\n${result.resourceForecasts}\n\nEnvironmental Risks:\n${result.environmentalRiskAssessments}\n\nRecommendations:\n${result.survivalRecommendations}`;
        if (result.distressSignalBroadcasted) {
          textDescription += `\n\nDistress Signal Status: ${result.distressSignalBroadcasted}`;
        }
    }


    try {
      const input = {
        photoDataUri: item.type === 'photo' ? item.content : undefined,
        videoDataUri: item.type === 'video' ? item.content : undefined,
        voiceDataUri: item.type === 'voice' ? item.content : undefined,
        textDescription: textDescription,
      };

      const rescueResponse = await sendDistressSignal(input);
      const rescueDataItem: Omit<DataItem, 'id' | 'timestamp'> = {
        type: 'hint',
        content: `<span class="text-destructive font-semibold">MANUAL DISTRESS SIGNAL SENT</span>. Artifact "${item.name || item.content}" sent. Confirmation: ${rescueResponse.confirmationId}.`,
        name: 'Distress Signal Confirmation'
      };
      addDataItem(rescueDataItem);
       toast({
        title: 'Artifact Sent',
        description: 'The selected data has been sent to rescue services.',
      });

    } catch (error) {
      console.error('Failed to send artifact:', error);
      toast({
        title: 'Send Failed',
        description: 'Could not send the artifact. Please check your connection.',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleAnalyze = async () => {
    const collectedData = dataItems
      .filter(item => ['photo', 'video', 'text', 'voice'].includes(item.type))
      .sort((a, b) => a.timestamp - b.timestamp); 

    if (collectedData.length === 0) {
      toast({
        title: 'No Data',
        description: 'Please add at least one piece of information to analyze.',
        variant: 'destructive',
      });
      return;
    }

    setLoading(true);

    const input: SurvivalReportInput = {
      photoDataUris: collectedData.filter(d => d.type === 'photo').map(d => d.content),
      videoDataUris: collectedData.filter(d => d.type === 'video').map(d => d.content),
      voiceMemos: collectedData.filter(d => d.type === 'voice').map(d => "User provided a voice memo."),
      textDescriptions: collectedData.filter(d => d.type === 'text').map(d => d.content),
    };

    try {
      const analysisResult = await generateSurvivalReport(input, isOnline);
      const resultItem: Omit<DataItem, 'id' | 'timestamp'> = {
        type: 'result',
        content: 'Survival Analysis Complete',
        name: `Analysis Report - ${new Date().toLocaleString()}`,
        resultData: analysisResult,
      };
      addDataItem(resultItem);
    } catch (error: any) {
      console.error('Analysis failed:', error);
      const errorMessage = error.message || 'An unknown error occurred.';

      const failureItem: Omit<DataItem, 'id' | 'timestamp'> = {
        type: 'hint',
        content: '<span class="text-destructive font-semibold">ANALYSIS FAILED</span>. All AI models were unreachable. The collected data has been saved. You can try again later.',
        name: 'Analysis Failure'
      };
      addDataItem(failureItem);
      
      toast({
        title: 'Analysis Failed',
        description: 'Could not generate survival report. Both primary and fallback AI models were unreachable. Please check your connection or try again later.',
        variant: 'destructive',
      });

    } finally {
        setLoading(false);
    }
  };
  
  const hasAnalysisResultsOnScreen = dataItems.some(item => item.type === 'result');
  const analysisResultsForDisplay = dataItems.filter(item => item.type === 'result');
  const collectedDataForDisplay = dataItems.filter(item => ['photo', 'video', 'text', 'voice'].includes(item.type));

  const renderResultViewerContent = (item: DataItem) => {
    const result = item.resultData as SurvivalReportOutput;
    return (
        <ScrollArea className="h-full max-h-[70vh] p-4 bg-input rounded-md">
            <div className="space-y-6 text-foreground/90">
                {result.distressSignalBroadcasted && (
                    <Alert variant="destructive" className="border-destructive/80 bg-destructive/10">
                        <AlertTriangle className="h-5 w-5" />
                        <AlertTitleUi className="font-headline text-lg text-destructive text-glow-destructive">Local Distress Beacon Status</AlertTitleUi>
                        <AlertDesc className="text-destructive/80">
                            {result.distressSignalBroadcasted}
                        </AlertDesc>
                    </Alert>
                )}
                <div>
                    <h3 className="font-headline text-xl text-accent text-glow-accent mb-2">Resource Forecasts</h3>
                    <p className="whitespace-pre-wrap">{result.resourceForecasts}</p>
                </div>
                <div>
                    <h3 className="font-headline text-xl text-accent text-glow-accent mb-2">Environmental Risk Assessments</h3>
                    <p className="whitespace-pre-wrap">{result.environmentalRiskAssessments}</p>
                </div>
                <div>
                    <h3 className="font-headline text-xl text-accent text-glow-accent mb-2">Survival Recommendations</h3>
                    <p className="whitespace-pre-wrap">{result.survivalRecommendations}</p>
                </div>
            </div>
        </ScrollArea>
    )
  }


  return (
    <div className="flex flex-col h-full overflow-hidden animate-in fade-in">
      <div className="flex-1 overflow-y-auto space-y-4 pr-2">
        {isCameraOpen && (
            <MediaCaptureDialog 
                mode="photo"
                open={isCameraOpen}
                onClose={() => setIsCameraOpen(false)}
                onCapture={handlePhotoCaptured}
                title="Take Photo"
            />
        )}
        {isVideoOpen && (
             <MediaCaptureDialog 
                mode="video"
                open={isVideoOpen}
                onClose={() => setIsVideoOpen(false)}
                onCapture={handleVideoCaptured}
                title="Record Video"
            />
        )}
         {isMicOpen && (
          <MediaCaptureDialog
            mode="voice"
            open={isMicOpen}
            onClose={() => setIsMicOpen(false)}
            onCapture={handleVoiceCaptured}
            title="Record Voice Memo"
          />
        )}

        {hasAnalysisResultsOnScreen && (
            <div className="space-y-4">
                <Card className="bg-transparent border-primary/50 hud-border">
                     <CardHeader className="flex flex-row items-start gap-4">
                        <BotMessageSquare className="h-10 w-10 text-primary text-glow-primary mt-1 flex-shrink-0" />
                        <div className="flex-grow">
                            <CardTitle className="font-headline text-3xl text-primary text-glow-primary">Current Analysis</CardTitle>
                            <CardDescription className="text-muted-foreground">Latest AI-generated assessment. Using model: {isOnline ? 'Gemini' : 'Gemma'}</CardDescription>
                        </div>
                    </CardHeader>
                    <CardContent>
                       {renderResultViewerContent(analysisResultsForDisplay[0])}
                    </CardContent>
                </Card>
            </div>
        )}

        <h2 className="font-headline text-3xl text-primary text-glow-primary pt-6">Data Collection</h2>
        <p className="text-muted-foreground">Add photos, videos, voice memos, and text descriptions of your surroundings for analysis.</p>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card className="bg-transparent hud-border">
            <CardHeader>
              <CardTitle className="font-headline text-xl flex items-center gap-2 text-accent text-glow-accent"><FileText /> Add Text or Voice</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              <Textarea
                placeholder="Type description..."
                value={currentText}
                onChange={(e) => setCurrentText(e.target.value)}
                className="bg-input border-primary/50 min-h-[100px]"
              />
              <div className="flex gap-2">
                <Button onClick={() => handleAddItem('text', currentText, 'Text Note')} className="flex-1" disabled={!currentText.trim()}><FileText className="mr-2"/> Add Text</Button>
                <Button onClick={() => setIsMicOpen(true)} className="flex-1"><Mic className="mr-2"/> Add Voice</Button>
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
           <Card className="bg-transparent hud-border">
            <CardHeader>
              <CardTitle className="font-headline text-xl flex items-center gap-2 text-accent text-glow-accent"><Video /> Add Video</CardTitle>
              <CardDescription className="text-muted-foreground">Record a short video of your surroundings.</CardDescription>
            </CardHeader>
            <CardContent>
              <Button onClick={() => setIsVideoOpen(true)} className="w-full">
                <Video className="mr-2" /> Record Video
              </Button>
            </CardContent>
          </Card>
        </div>
        
        <Dialog open={isViewerOpen} onOpenChange={setIsViewerOpen}>
          <DialogContent className="max-w-4xl w-full hud-border">
            <DialogHeader>
              <DialogTitle className="font-headline text-2xl text-primary text-glow-primary">{viewingItem?.name || 'Artifact Viewer'}</DialogTitle>
               {viewingItem?.type === 'result' && <DialogDescription>This is a generated survival report.</DialogDescription>}
            </DialogHeader>
            <div className="mt-4 max-h-[80vh] overflow-auto">
              {viewingItem?.type === 'photo' && (
                <Image src={viewingItem.content} alt={viewingItem.name || 'Photo'} width={1920} height={1080} className="rounded-md w-full h-auto object-contain" />
              )}
              {viewingItem?.type === 'video' && (
                <video src={viewingItem.content} controls autoPlay className="w-full rounded-md" />
              )}
              {viewingItem?.type === 'voice' && (
                  <audio src={viewingItem.content} controls autoPlay className="w-full" />
              )}
               {viewingItem?.type === 'text' && (
                <ScrollArea className="h-full max-h-[70vh] p-4 bg-input rounded-md">
                   <p className="text-foreground/90 whitespace-pre-wrap">{viewingItem.content}</p>
                </ScrollArea>
              )}
               {viewingItem?.type === 'result' && viewingItem && renderResultViewerContent(viewingItem)}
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
                  <li key={item.id} className="flex items-center gap-3 bg-input/70 p-2 rounded-md group">
                    <button
                      className="flex-shrink-0 h-12 w-16 bg-black rounded-sm flex items-center justify-center cursor-pointer hover:opacity-80 transition-opacity"
                      onClick={() => handleViewItem(item)}
                      aria-label={`View ${item.name || item.type}`}
                    >
                      {item.type === 'photo' && <Image src={item.content} alt={item.name || 'Photo preview'} width={64} height={48} className="object-cover h-12 w-16 rounded-sm" />}
                      {item.type === 'video' && <Video className="h-6 w-6 text-accent" />}
                      {item.type === 'voice' && <Music className="h-6 w-6 text-accent" />}
                      {item.type === 'text' && <FileText className="h-6 w-6 text-accent" />}
                    </button>
                    <div className="flex-1 min-w-0">
                      <p className="truncate font-semibold text-sm">{item.name || 'Data Item'}</p>
                      {item.type === 'text' && <p className="text-xs text-muted-foreground truncate">{item.content}</p>}
                       {item.type !== 'text' && <p className="text-xs text-muted-foreground truncate">{item.type.charAt(0).toUpperCase() + item.type.slice(1)} Data</p>}
                    </div>
                    <div className="flex items-center">
                        <AlertDialog>
                          <AlertDialogTrigger asChild>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8 text-muted-foreground hover:text-destructive"
                              aria-label={`Send ${item.name || 'item'} to rescue`}
                            >
                              <Siren className="h-4 w-4" />
                            </Button>
                          </AlertDialogTrigger>
                          <AlertDialogContent>
                            <AlertDialogHeader>
                              <AlertDialogTitle>Send Artifact to Rescue?</AlertDialogTitle>
                              <AlertDialogDescription>
                                This will send the artifact to emergency services as critical evidence.
                                Are you sure you want to send: <br/>
                                <span className="font-semibold italic mt-2 block">"{item.name || item.type}"</span>
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel>Cancel</AlertDialogCancel>
                              <AlertDialogAction onClick={() => handleSendArtifact(item)}>
                                Send to Rescue
                              </AlertDialogAction>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>
                        <AlertDialog>
                          <AlertDialogTrigger asChild>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8 text-muted-foreground hover:text-destructive"
                              aria-label={`Delete ${item.name || 'item'}`}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </AlertDialogTrigger>
                          <AlertDialogContent>
                            <AlertDialogHeader>
                              <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                              <AlertDialogDescription>
                                This action cannot be undone. This will permanently delete the item: <br/>
                                <span className="font-semibold italic mt-2 block">"{item.name || item.type}"</span>
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel>Cancel</AlertDialogCancel>
                              <AlertDialogAction onClick={() => deleteDataItem(item.id)}>
                                Continue
                              </AlertDialogAction>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-muted-foreground text-center py-4">No data added yet.</p>
            )}
          </CardContent>
        </Card>

        {analysisResultsForDisplay.length > 0 && (
           <Card className="bg-transparent hud-border">
              <CardHeader>
                <CardTitle className="font-headline text-xl text-primary text-glow-primary">Analysis Results</CardTitle>
                <CardDescription>{analysisResultsForDisplay.length} report(s) available.</CardDescription>
              </CardHeader>
              <CardContent>
                <ul className="space-y-3 max-h-60 overflow-y-auto pr-2">
                  {analysisResultsForDisplay.map((item) => (
                    <li key={item.id} className="flex items-center gap-3 bg-input/70 p-2 rounded-md group">
                      <div className="flex-shrink-0 h-12 w-16 bg-black rounded-sm flex items-center justify-center">
                        <BotMessageSquare className="h-6 w-6 text-primary" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="truncate font-semibold text-sm">{item.name || 'Analysis Report'}</p>
                        <p className="text-xs text-muted-foreground truncate">{item.content}</p>
                      </div>
                      <div className="flex items-center">
                          <Button
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8 text-muted-foreground hover:text-primary"
                              onClick={() => handleViewItem(item)}
                              aria-label={`View ${item.name || 'report'}`}
                          >
                              <Eye className="h-4 w-4" />
                          </Button>
                          <AlertDialog>
                            <AlertDialogTrigger asChild>
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8 text-muted-foreground hover:text-destructive"
                                aria-label={`Send ${item.name || 'report'} to rescue`}
                              >
                                <Siren className="h-4 w-4" />
                              </Button>
                            </AlertDialogTrigger>
                            <AlertDialogContent>
                              <AlertDialogHeader>
                                <AlertDialogTitle>Send Report to Rescue?</AlertDialogTitle>
                                <AlertDialogDescription>
                                  This will send the full analysis report to emergency services.
                                  Are you sure you want to send: <br/>
                                  <span className="font-semibold italic mt-2 block">"{item.name || 'Analysis Report'}"</span>
                                </AlertDialogDescription>
                              </AlertDialogHeader>
                              <AlertDialogFooter>
                                <AlertDialogCancel>Cancel</AlertDialogCancel>
                                <AlertDialogAction onClick={() => handleSendArtifact(item)}>
                                  Send to Rescue
                                </AlertDialogAction>
                              </AlertDialogFooter>
                            </AlertDialogContent>
                          </AlertDialog>
                          <AlertDialog>
                            <AlertDialogTrigger asChild>
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8 text-muted-foreground hover:text-destructive"
                                aria-label={`Delete ${item.name || 'report'}`}
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </AlertDialogTrigger>
                            <AlertDialogContent>
                              <AlertDialogHeader>
                                <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                                <AlertDialogDescription>
                                  This action cannot be undone. This will permanently delete the report: <br/>
                                  <span className="font-semibold italic mt-2 block">"{item.name || 'Analysis Report'}"</span>
                                </AlertDialogDescription>
                              </AlertDialogHeader>
                              <AlertDialogFooter>
                                <AlertDialogCancel>Cancel</AlertDialogCancel>
                                <AlertDialogAction onClick={() => deleteDataItem(item.id)}>
                                  Continue
                                </AlertDialogAction>
                              </AlertDialogFooter>
                            </AlertDialogContent>
                          </AlertDialog>
                      </div>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
        )}
        
        <div className="pt-4">
            <Button onClick={handleAnalyze} size="lg" className="w-full font-headline text-xl" disabled={collectedDataForDisplay.length === 0 || isLoading}>
            {isLoading ? <Loader2 className="animate-spin" /> : 'Analyze Collected Data'}
            </Button>
        </div>

      </div>
    </div>
  );
}
