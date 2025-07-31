import type { AnalysisInput, FinalReportOutput } from '@/ai/schemas';

// This is a placeholder implementation.
// It will be replaced with the actual Gemma 3n on-device model.
export async function runOfflineAnalysis(input: AnalysisInput): Promise<FinalReportOutput> {
  console.log("Running OFFLINE analysis with Gemma (placeholder)...", input);

  // Simulate a short delay
  await new Promise(resolve => setTimeout(resolve, 2000));

  // Return a mock report that matches the required structure
  const mockReport: FinalReportOutput = {
    resourceDashboard: {
      water: { status: 'Sufficient', forecastHours: 48, percentage: 90 },
      food: { status: 'Moderate', forecastHours: 24, percentage: 50 },
      deviceBattery: { status: 'Critical', forecastHours: 4, percentage: 15 },
    },
    environmentAnalysis: {
      riskAssessment: "[OFFLINE ANALYSIS] The area appears to be structurally unstable. Debris is visible. Proceed with caution.",
      referencePhoto: input.photos[0] || undefined,
      highRiskZone: {
        box: { x1: 0.1, y1: 0.1, x2: 0.9, y2: 0.9 },
        reason: 'Unstable Area'
      }
    },
    actionPlan: [
      { icon: 'ShieldCheck', recommendation: 'Find stable shelter immediately.' },
      { icon: 'LocateFixed', recommendation: 'Stay in your current location until the structure is assessed.' },
      { icon: 'Droplets', recommendation: 'Conserve water. Drink only when necessary.' },
    ]
  };

  return mockReport;
}