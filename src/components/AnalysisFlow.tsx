
'use client';

import { useState, useRef, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { Camera, FileText, Loader2, Mic, Upload, Video, Trash2, Siren, BotMessageSquare, XCircle } from 'lucide-react';
import type { DataItem } from './Feed';
import { MediaCaptureDialog } from './MediaCaptureDialog';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from './ui/alert-dialog';
import { AnalysisPipeline } from './AnalysisPipeline';

interface AnalysisFlowProps {
  allDataItems: DataItem[];
  addDataItem: (item: Omit<DataItem, 'id' | 'timestamp'>) => Promise<DataItem>;
  deleteDataItem: (id: string) => void;
  isOnline: boolean;
  setLoading: (isLoading: boolean) => void;
  onAnalysisComplete: (newItem: DataItem) => void;
  onCancel: () => void;
  onViewItem: (item: DataItem) => void;
}

export function AnalysisFlow({ 
  allDataItems, 
  addDataItem, 
  deleteDataItem, 
  isOnline, 
  setLoading, 
  onAnalysisComplete,
  onCancel,
  onViewItem,
}: AnalysisFlowProps) {
  const [currentText, setCurrentText] = useState('');
  const [isCameraOpen, setIsCameraOpen] = useState(false);
  const [isVideoOpen, setIsVideoOpen] = useState(false);
  const [isMicOpen, setIsMicOpen] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const isSosFlow = allDataItems.some(item => item.name?.includes('SOS Scan Video'));
    if (isSosFlow) {
      setIsAnalyzing(true);
    }
  }, []);

  const collectedDataForDisplay = allDataItems.filter(item => ['photo', 'video', 'text', 'voice'].includes(item.type));
  const reports = allDataItems.filter(item => item.type === 'result');

  const handleAddItem = (type: DataItem['type'], content: string, name?: string) => {
    if (type === 'text' && !content.trim()) return;
    const newItem: Omit<DataItem, 'id' | 'timestamp'> = { type, content, name };
    addDataItem(newItem);
    if (type === 'text') {
      setCurrentText('');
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
  
  const handleStartAnalysis = () => {
    if (collectedDataForDisplay.filter(d => d.type === 'photo').length === 0) {
        toast({
            variant: 'destructive',
            title: "Photo Required",
            description: "Please add at least one photo for the environment analysis.",
        });
        return;
    }
    setIsAnalyzing(true);
  }

  if (isAnalyzing) {
    return (
      <AnalysisPipeline 
        collectedData={collectedDataForDisplay}
        isOnline={isOnline}
        setLoading={setLoading}
        onComplete={(newItem) => {
            onCancel(); // Return to ready state
            if (newItem) {
                onAnalysisComplete(newItem); // Pop up the dialog
            }
        }}
        addDataItem={addDataItem}
      />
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

        <div className="flex justify-between items-center">
          <h2 className="font-headline text-3xl text-primary text-glow-primary pt-6">Data Collection</h2>
          <Button variant="ghost" onClick={onCancel}><XCircle className="mr-2" /> Cancel</Button>
        </div>
        <p className="text-muted-foreground">Add photos, videos, voice memos, and text descriptions of your surroundings for analysis. <span className="text-primary font-semibold">At least one photo is required.</span></p>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
           <Card className="bg-transparent hud-border">
            <CardHeader>
              <CardTitle className="font-headline text-xl flex items-center gap-2 text-accent text-glow-accent"><FileText /> Add Text</CardTitle>
               <CardDescription className="text-muted-foreground">Add a written description of the situation.</CardDescription>
            </CardHeader>
            <CardContent>
              <Textarea
                placeholder="Type description..."
                value={currentText}
                onChange={(e) => setCurrentText(e.target.value)}
                className="bg-input border-primary/50 min-h-[100px]"
              />
              <div className="flex gap-2 pt-2">
                <Button onClick={() => handleAddItem('text', currentText, 'Text Note')} className="w-full" disabled={!currentText.trim()}><FileText className="mr-2"/> Add Text</Button>
              </div>
            </CardContent>
          </Card>
          <Card className="bg-transparent hud-border">
            <CardHeader>
              <CardTitle className="font-headline text-xl flex items-center gap-2 text-accent text-glow-accent"><Camera /> Add Photo</CardTitle>
              <CardDescription className="text-muted-foreground">Take a new photo or upload an existing one.</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-2">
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
              <CardTitle className="font-headline text-xl flex items-center gap-2 text-accent text-glow-accent"><Video /> Add Media Recording</CardTitle>
              <CardDescription className="text-muted-foreground">Record a video or a voice memo.</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-2">
              <Button onClick={() => setIsVideoOpen(true)} className="w-full">
                <Video className="mr-2" /> Record Video
              </Button>
               <Button onClick={() => setIsMicOpen(true)} className="w-full">
                <Mic className="mr-2"/> Add Voice
              </Button>
            </CardContent>
          </Card>
        </div>
        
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
                    <div className="flex items-center gap-3 flex-1 min-w-0 cursor-pointer" onClick={() => onViewItem(item)}>
                      <div className="flex-shrink-0 h-12 w-16 bg-black rounded-sm flex items-center justify-center">
                        {item.type === 'photo' && <img src={item.content} alt={item.name || 'Photo preview'} className="object-cover h-12 w-16 rounded-sm" />}
                        {item.type === 'video' && <Video className="h-6 w-6 text-accent" />}
                        {item.type === 'voice' && <Mic className="h-6 w-6 text-accent" />}
                        {item.type === 'text' && <FileText className="h-6 w-6 text-accent" />}
                      </div>
                      <div className="flex-1 min-w-0 text-left">
                        <p className="truncate font-semibold text-sm">{item.name || 'Data Item'}</p>
                        {item.type === 'text' && <p className="text-xs text-muted-foreground truncate">{item.content}</p>}
                        {item.type !== 'text' && <p className="text-xs text-muted-foreground truncate">{item.type.charAt(0).toUpperCase() + item.type.slice(1)} Data</p>}
                      </div>
                    </div>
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
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-muted-foreground text-center py-4">No data added yet.</p>
            )}
          </CardContent>
        </Card>

        <div className="pt-4">
            <Button onClick={handleStartAnalysis} size="lg" className="w-full font-headline text-xl" disabled={collectedDataForDisplay.length === 0}>
                Analyze Collected Data
            </Button>
        </div>

        <div className="pt-6">
          <Card className="bg-transparent hud-border">
            <CardHeader>
              <CardTitle className="font-headline text-xl text-primary text-glow-primary">Analysis Results</CardTitle>
              <CardDescription>{reports.length} result(s) available.</CardDescription>
            </CardHeader>
            <CardContent>
              {reports.length > 0 ? (
                <ul className="space-y-3 max-h-60 overflow-y-auto pr-2">
                  {reports.map((item) => (
                    <li key={item.id} className="flex items-center gap-3 bg-input/70 p-2 rounded-md group hover:bg-primary/10 cursor-pointer" onClick={() => onViewItem(item)}>
                      <div className="flex items-center gap-3 flex-1 min-w-0">
                        <div className="flex-shrink-0 h-12 w-16 bg-black rounded-sm flex items-center justify-center">
                          <BotMessageSquare className="h-6 w-6 text-accent" />
                        </div>
                        <div className="flex-1 min-w-0 text-left">
                          <p className="truncate font-semibold text-sm">{item.name || 'Analysis Result'}</p>
                          <p className="text-xs text-muted-foreground truncate">{new Date(item.timestamp).toLocaleString()}</p>
                        </div>
                      </div>
                      <AlertDialog>
                        <AlertDialogTrigger asChild>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 text-muted-foreground hover:text-destructive"
                            aria-label={`Delete ${item.name || 'result'}`}
                            onClick={(e) => e.stopPropagation()} // Prevent click from bubbling to the li
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                          <AlertDialogHeader>
                            <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                            <AlertDialogDescription>
                              This action cannot be undone. This will permanently delete the result: <br/>
                              <span className="font-semibold italic mt-2 block">"{item.name || 'Analysis Result'}"</span>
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
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-muted-foreground text-center py-4">No analysis results yet.</p>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
