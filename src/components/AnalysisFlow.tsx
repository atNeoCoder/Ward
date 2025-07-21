'use client';

import { useState } from 'react';
import type { SurvivalReportInput, SurvivalReportOutput } from '@/ai/flows/generate-survival-report';
import { generateSurvivalReport } from '@/ai/flows/generate-survival-report';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { Camera, FileText, Loader2, Mic, BotMessageSquare } from 'lucide-react';

type DataItem = {
  type: 'photo' | 'voice' | 'text';
  content: string;
};

export function AnalysisFlow() {
  const [stage, setStage] = useState<'input' | 'loading' | 'result'>('input');
  const [dataItems, setDataItems] = useState<DataItem[]>([]);
  const [currentText, setCurrentText] = useState('');
  const [result, setResult] = useState<SurvivalReportOutput | null>(null);
  const { toast } = useToast();

  const handleAddItem = (type: DataItem['type'], content: string) => {
    if (!content.trim()) return;
    setDataItems([...dataItems, { type, content }]);
    if (type === 'text' || type === 'voice') {
      setCurrentText('');
    }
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
      voiceMemos: dataItems.filter(d => d.type === 'voice').map(d => d.content),
      textDescriptions: dataItems.filter(d => d.type === 'text').map(d => d.content),
    };

    try {
      const analysisResult = await generateSurvivalReport(input);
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

  if (stage === 'loading') {
    return (
      <div className="flex flex-col items-center justify-center h-full text-center text-primary">
        <Loader2 className="h-16 w-16 animate-spin text-glow-primary" />
        <p className="mt-4 font-headline text-2xl">ANALYZING DATA...</p>
        <p className="text-muted-foreground">The AI is assessing your situation.</p>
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
                    <CardDescription className="text-muted-foreground">AI-generated assessment based on your input.</CardDescription>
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
                 <Button onClick={() => { setStage('input'); setDataItems([]); }} className="w-full mt-6">
                    Start New Analysis
                </Button>
            </CardContent>
        </Card>
    );
}


  return (
    <div className="space-y-4 animate-in fade-in">
      <h2 className="font-headline text-3xl text-primary text-glow-primary">Data Collection</h2>
      <p className="text-muted-foreground">Add photos, voice memos, and text descriptions of your surroundings for analysis.</p>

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
              <Button onClick={() => handleAddItem('text', currentText)} className="flex-1"><FileText className="mr-2"/> Add Text</Button>
              <Button onClick={() => handleAddItem('voice', currentText)} className="flex-1"><Mic className="mr-2"/> Add Voice</Button>
            </div>
          </CardContent>
        </Card>
        <Card className="bg-transparent hud-border">
          <CardHeader>
            <CardTitle className="font-headline text-xl flex items-center gap-2 text-accent text-glow-accent"><Camera /> Add Photo</CardTitle>
             <CardDescription className="text-muted-foreground">Mocks adding a photo.</CardDescription>
          </CardHeader>
          <CardContent>
            <Button onClick={() => handleAddItem('photo', 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=')} className="w-full">
              <Camera className="mr-2" /> Add Surroundings Photo
            </Button>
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
            <ul className="space-y-2">
              {dataItems.map((item, index) => (
                <li key={index} className="flex items-center gap-2 bg-input p-2 rounded-md">
                  {item.type === 'photo' && <Camera className="h-5 w-5 text-accent" />}
                  {item.type === 'voice' && <Mic className="h-5 w-5 text-accent" />}
                  {item.type === 'text' && <FileText className="h-5 w-5 text-accent" />}
                  <span className="truncate flex-1 text-muted-foreground">{item.type === 'photo' ? 'Photo of surroundings' : item.content}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-muted-foreground text-center py-4">No data added yet.</p>
          )}
        </CardContent>
      </Card>
      
      <Button onClick={handleAnalyze} size="lg" className="w-full font-headline text-xl">
        Analyze Collected Data
      </Button>
    </div>
  );
}
