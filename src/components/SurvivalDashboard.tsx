
'use client';

import type { FinalReportOutput } from '@/ai/schemas';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Droplets, Utensils, Smartphone, ShieldCheck, HeartPulse, LocateFixed, Move, Home, Wind, Phone } from 'lucide-react';
import { Progress } from './ui/progress';
import { Badge } from './ui/badge';
import Image from 'next/image';

interface SurvivalDashboardProps {
  report: FinalReportOutput;
}

const getStatusColor = (status: string) => {
    switch (status) {
        case 'Sufficient': return 'bg-green-500';
        case 'Moderate': return 'bg-yellow-500';
        case 'Critical': return 'bg-orange-500';
        case 'Depleted': return 'bg-red-500';
        default: return 'bg-gray-500';
    }
}

const getStatusBadgeVariant = (status: string): "default" | "secondary" | "destructive" | "outline" => {
    switch (status) {
        case 'Sufficient': return 'default';
        case 'Moderate': return 'secondary';
        case 'Critical': return 'destructive';
        case 'Depleted': return 'destructive';
        default: return 'outline';
    }
}

const iconMap: { [key: string]: React.ElementType } = {
  ShieldCheck, Droplets, HeartPulse, Utensils, Phone, LocateFixed, Move, Home, Wind,
};

export function SurvivalDashboard({ report }: SurvivalDashboardProps) {
  const { resourceDashboard, environmentAnalysis, actionPlan } = report;
  const photo = environmentAnalysis.referencePhoto;
  
  const renderResourceCard = (
    title: string, 
    Icon: React.ElementType, 
    data?: { status: string; forecastHours: number; percentage: number }
  ) => {
    if (!data) return null;
    return (
        <Card className="bg-card/50 hud-border flex-1 min-w-[180px]">
            <CardHeader className="flex-row items-center justify-between pb-2">
                <CardTitle className="text-lg font-headline text-accent">{title}</CardTitle>
                <Icon className="h-6 w-6 text-accent" />
            </CardHeader>
            <CardContent>
                <div className="flex items-baseline gap-2">
                   <p className="text-3xl font-bold text-glow-primary">{data.percentage}%</p>
                   <p className="text-sm text-muted-foreground">({data.forecastHours} hrs)</p>
                </div>
                <Progress value={data.percentage} className="h-2 mt-2" indicatorClassName={getStatusColor(data.status)} />
                <Badge variant={getStatusBadgeVariant(data.status)} className="mt-2">{data.status}</Badge>
            </CardContent>
        </Card>
    )
  }

  return (
    <div className="space-y-4 p-1">
        <h3 className="font-headline text-2xl text-primary text-glow-primary">Resource Dashboard</h3>
        <div className="flex flex-wrap md:flex-row gap-4">
            {renderResourceCard('Water', Droplets, resourceDashboard.water)}
            {renderResourceCard('Food', Utensils, resourceDashboard.food)}
            {renderResourceCard('Battery', Smartphone, resourceDashboard.deviceBattery)}
        </div>
        
        <h3 className="font-headline text-2xl text-primary text-glow-primary pt-4">Environment Analysis</h3>
        <Card className="bg-card/50 hud-border">
            <CardHeader>
                <CardTitle className="text-lg font-headline text-accent">Risk Assessment</CardTitle>
            </CardHeader>
            <CardContent>
                <p className="text-muted-foreground">{environmentAnalysis.riskAssessment}</p>
                 {photo?.uri && (
                    <div className="relative mt-4 rounded-lg overflow-hidden hud-border">
                        <Image src={photo.uri} alt="Environment analysis" width={800} height={600} className="w-full h-auto" />
                        {environmentAnalysis.highRiskZone && (
                            <div className="absolute border-2 border-destructive rounded-md animate-pulse"
                                 style={{
                                    left: `${environmentAnalysis.highRiskZone.box.x1 * 100}%`,
                                    top: `${environmentAnalysis.highRiskZone.box.y1 * 100}%`,
                                    width: `${(environmentAnalysis.highRiskZone.box.x2 - environmentAnalysis.highRiskZone.box.x1) * 100}%`,
                                    height: `${(environmentAnalysis.highRiskZone.box.y2 - environmentAnalysis.highRiskZone.box.y1) * 100}%`
                                 }}>
                                <Badge variant="destructive" className="absolute -top-2 -right-2">{environmentAnalysis.highRiskZone.reason}</Badge>
                            </div>
                        )}
                        {environmentAnalysis.safeZone && (
                            <div className="absolute border-2 border-primary rounded-md"
                                 style={{
                                    left: `${environmentAnalysis.safeZone.box.x1 * 100}%`,
                                    top: `${environmentAnalysis.safeZone.box.y1 * 100}%`,
                                    width: `${(environmentAnalysis.safeZone.box.x2 - environmentAnalysis.safeZone.box.x1) * 100}%`,
                                    height: `${(environmentAnalysis.safeZone.box.y2 - environmentAnalysis.safeZone.box.y1) * 100}%`
                                 }}>
                                 <Badge className="absolute -top-2 -right-2">{environmentAnalysis.safeZone.reason}</Badge>
                            </div>
                        )}
                    </div>
                 )}
            </CardContent>
        </Card>

        <h3 className="font-headline text-2xl text-primary text-glow-primary pt-4">Action Plan</h3>
        <Card className="bg-card/50 hud-border">
             <CardContent className="pt-6">
                <ol className="space-y-4">
                    {actionPlan.map((action, index) => {
                       const Icon = iconMap[action.icon] || ShieldCheck;
                       return (
                            <li key={index} className="flex items-start gap-4">
                                <span className="flex items-center justify-center h-8 w-8 rounded-full bg-primary/20 text-primary font-bold text-lg flex-shrink-0">{index + 1}</span>
                                <div className="flex-1 pt-1 flex items-center gap-3">
                                    <Icon className="h-6 w-6 text-accent"/>
                                    <p className="text-base">{action.recommendation}</p>
                                </div>
                            </li>
                       )
                    })}
                </ol>
             </CardContent>
        </Card>
    </div>
  );
}

// Add this to Progress component to allow dynamic coloring
declare module 'react' {
  interface CSSProperties {
    '--indicator-color'?: string;
  }
}

    