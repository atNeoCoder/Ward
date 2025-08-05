import type { AnalysisInput, FinalReportOutput } from '@/ai/schemas';

// This is a placeholder for the ONLINE Gemini analysis.
// It mimics the real AI output structure to ensure the UI works correctly
// without making a real API call, thus preventing API-related errors during UI development.
export async function runOnlineAnalysisPlaceholder(input: AnalysisInput): Promise<FinalReportOutput> {
  console.log("Running ONLINE analysis with Gemini (PLACEHOLDER)...", input);

  // Simulate a slightly shorter delay than offline to differentiate
  await new Promise(resolve => setTimeout(resolve, 1000));

  // Return a mock report with a distinct "ONLINE" message
  const mockReport: FinalReportOutput = {
    resourceDashboard: {
      water: { status: 'Good', forecastHours: 72, percentage: 95 },
      food: { status: 'Sufficient', forecastHours: 48, percentage: 75 },
      deviceBattery: { status: 'High', forecastHours: 18, percentage: 80 },
    },
    environmentAnalysis: {
      riskAssessment: "[ONLINE ANALYSIS] Advanced satellite data suggests the primary exit to the north is blocked. Alternative route to the east is recommended.",
      referencePhoto: input.photos && input.photos.length > 0 ? input.photos[0] : undefined,
      highRiskZone: {
        box: { x1: 0.2, y1: 0.5, x2: 0.8, y2: 0.7 },
        reason: 'Blocked Exit'
      }
    },
    actionPlan: [
      { icon: 'Route', recommendation: 'Proceed to the alternative eastern exit.' },
      { icon: 'BatteryCharging', recommendation: 'Keep device on low power mode to conserve battery.' },
      { icon: 'Signal', recommendation: 'Check for public safety alerts every 30 minutes.' },
    ]
  };

  return mockReport;
}
