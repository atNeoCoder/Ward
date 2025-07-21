'use client';

import { useState, useRef, useEffect } from 'react';
import type { SurvivalReportInput, SurvivalReportOutput } from '@/ai/flows/generate-survival-report';
import { generateSurvivalReport } from '@/ai/flows/generate-survival-report';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { Camera, FileText, Loader2, Mic, BotMessageSquare, Upload, Trash2, Video } from 'lucide-react';
import type { DataItem } from './Feed';
import { Alert, AlertDescription, AlertTitle } from './ui/alert';

interface AnalysisFlowProps {
  dataItems: DataItem[];
  setDataItems: React.Dispatch<React.SetStateAction<DataItem[]>>;
  isOnline: boolean;
}

export function AnalysisFlow({ dataItems, setDataItems, isOnline }: AnalysisFlowProps) {
  const [stage, setStage] = useState<'input' | 'loading' | 'result'>('input');
  const [currentText, setCurrentText] = useState('');
  const [result, setResult] = useState<SurvivalReportOutput | null>(null);
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleAddItem = (type: DataItem['type'], content: string, name?: string) => {
    if (!content.trim()) return;
    setDataItems(prev => [...prev, { id: Date.now().toString(), type, content, name }]);
    if (type === 'text' || type === 'voice') {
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
  };
  
  const removeItem = (id: string) => {
    setDataItems(prevItems => prevItems.filter(item => item.id !== id));
  };


  const handleAnalyze = async () => {
    if (dataItems.length === 0) {
      toast({
        title: 'No Data',
        description: 'Please add at least one piece of information to analyze.',
        variant: 'destructive',
      });
      return;
    }

    setStage('loading');

    const input: SurvivalReportInput = {
      photoDataUris: dataItems.filter(d => d.type === 'photo').map(d => d.content),
      videoDataUris: dataItems.filter(d => d.type === 'video').map(d => d.content),
      voiceMemos: dataItems.filter(d => d.type === 'voice').map(d => d.content),
      textDescriptions: dataItems.filter(d => d.type === 'text').map(d => d.content),
    };

    try {
      const analysisResult = await generateSurvivalReport(input, isOnline);
      setResult(analysisResult);
      setStage('result');
    } catch (error) {
      console.error('Analysis failed:', error);
      toast({
        title: 'Analysis Failed',
        description: 'Could not generate survival report. Please try again.',
        variant: 'destructive',
      });
      setStage('input');
    }
  };

  const startNewAnalysis = () => {
    setStage('input');
    setResult(null);
    // Data is persisted, not cleared.
    // setDataItems([]); 
  }

  if (stage === 'loading') {
    return (
      <div className="flex flex-col items-center justify-center h-full text-center text-primary">
        <Loader2 className="h-16 w-16 animate-spin text-glow-primary" />
        <p className="mt-4 font-headline text-2xl">ANALYZING DATA...</p>
        <p className="text-muted-foreground">The AI is assessing your situation.</p>
        <p className="mt-2 text-sm text-foreground/50">Using model: {isOnline ? 'Gemini 2.0 Flash Preview' : 'Gemma 3N 4B Multimodal'}</p>
      </div>
    );
  }

  if (stage === 'result' && result) {
    return (
        <Card className="bg-transparent border-primary/50 hud-border animate-in fade-in">
             <CardHeader className="flex flex-row items-center gap-4">
                <BotMessageSquare className="h-10 w-10 text-primary text-glow-primary" />
                <div>
                    <CardTitle className="font-headline text-3xl text-primary text-glow-primary">Survival Analysis Complete</CardTitle>
                    <CardDescription className="text-muted-foreground">AI-generated assessment based on your input. Using model: {isOnline ? 'Gemini 2.0 Flash Preview' : 'Gemma 3N 4B Multimodal'}</CardDescription>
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
                 <Button onClick={startNewAnalysis} className="w-full mt-6">
                    Back to Data Collection
                </Button>
            </CardContent>
        </Card>
    );
}


  return (
    <div className="space-y-4 animate-in fade-in">
      <h2 className="font-headline text-3xl text-primary text-glow-primary">Data Collection</h2>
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
              <Button onClick={() => handleAddItem('text', currentText, 'Text Note')} className="flex-1"><FileText className="mr-2"/> Add Text</Button>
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
            <Button onClick={() => toast({ title: 'Info', description: 'Taking a photo from this view will be implemented soon. Please use the SOS scan to capture live video/images for now.'})} className="w-full">
              <Camera className="mr-2" /> Take Photo
            </Button>
            <Button onClick={() => fileInputRef.current?.click()} className="w-full">
              <Upload className="mr-2" /> Upload from Disk
            </Button>
            <input type="file" ref={fileInputRef} onChange={handleFileChange} accept="image/*" className="hidden" />
          </CardContent>
        </Card>
      </div>

      <Card className="bg-transparent hud-border">
        <CardHeader>
          <CardTitle className="font-headline text-xl text-primary text-glow-primary">Collected Data</CardTitle>
          <CardDescription>{dataItems.length} item(s) ready for analysis.</CardDescription>
        </CardHeader>
        <CardContent>
          {dataItems.length > 0 ? (
            <ul className="space-y-2 max-h-60 overflow-y-auto pr-2">
              {dataItems.map((item) => (
                <li key={item.id} className="flex items-center gap-2 bg-input p-2 rounded-md group">
                  {item.type === 'photo' && <Camera className="h-5 w-5 text-accent" />}
                  {item.type === 'video' && <Video className="h-5 w-5 text-accent" />}
                  {item.type === 'voice' && <Mic className="h-5 w-5 text-accent" />}
                  {item.type === 'text' && <FileText className="h-5 w-5 text-accent" />}
                  <span className="truncate flex-1 text-muted-foreground">{item.name || (item.type === 'photo' ? 'Uploaded Photo' : item.content)}</span>
                  <Button variant="ghost" size="icon" className="h-6 w-6 opacity-50 group-hover:opacity-100" onClick={() => removeItem(item.id)}>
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
      
      <Button onClick={handleAnalyze} size="lg" className="w-full font-headline text-xl" disabled={dataItems.length === 0}>
        Analyze Collected Data
      </Button>
    </div>
  );
}
