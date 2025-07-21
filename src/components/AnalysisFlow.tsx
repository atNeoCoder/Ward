'use client';

import { useState, useRef } from 'react';
import type { SurvivalReportInput, SurvivalReportOutput } from '@/ai/flows/generate-survival-report';
import { generateSurvivalReport } from '@/ai/flows/generate-survival-report';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { Camera, FileText, Loader2, Mic, BotMessageSquare, Upload, Trash2, Video } from 'lucide-react';
import type { DataItem } from './Feed';

interface AnalysisFlowProps {
  dataItems: DataItem[];
  setDataItems: React.Dispatch<React.SetStateAction<DataItem[]>>;
  addDataItem: (item: DataItem) => void;
  isOnline: boolean;
}

export function AnalysisFlow({ dataItems, setDataItems, addDataItem, isOnline }: AnalysisFlowProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [currentText, setCurrentText] = useState('');
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleAddItem = (type: DataItem['type'], content: string, name?: string) => {
    if (!content.trim()) return;
    const newItem: DataItem = { id: Date.now().toString(), type, content, name };
    setDataItems(prev => [...prev, newItem]);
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
      const resultItem: DataItem = {
        id: `result-${Date.now()}`,
        type: 'result',
        content: 'Survival Analysis Complete',
        resultData: analysisResult,
      };
      addDataItem(resultItem);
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
                                    <CardDescription className="text-muted-foreground">AI-generated assessment. Using model: {isOnline ? 'Gemini 1.5 Flash' : 'Gemma 3N 4B'}</CardDescription>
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
          <CardDescription>{dataItems.filter(item => ['photo', 'video', 'text', 'voice'].includes(item.type)).length} item(s) ready for analysis.</CardDescription>
        </CardHeader>
        <CardContent>
          {dataItems.filter(item => ['photo', 'video', 'text', 'voice'].includes(item.type)).length > 0 ? (
            <ul className="space-y-2 max-h-60 overflow-y-auto pr-2">
              {dataItems.filter(item => ['photo', 'video', 'text', 'voice'].includes(item.type)).map((item) => (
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
      
      <Button onClick={handleAnalyze} size="lg" className="w-full font-headline text-xl" disabled={dataItems.filter(item => ['photo', 'video', 'text', 'voice'].includes(item.type)).length === 0 || isLoading}>
        {isLoading ? <Loader2 className="animate-spin" /> : 'Analyze Collected Data'}
      </Button>
    </div>
  );
}
