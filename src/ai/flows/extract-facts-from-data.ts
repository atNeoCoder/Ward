'use server';

/**
 * @fileOverview Implements a new, radically simplified text-only analysis process.
 * This is a temporary measure to ensure stability and performance to meet deadlines.
 * It bypasses all image/video processing and complex schema generation.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';
import { FinalReportOutputSchema } from './schemas';
import type { FinalReportOutput } from './schemas';

const FAST_MODEL = 'googleai/gemini-1.5-flash-latest';

// A simplified input schema that only considers text.
const SimpleTextInputSchema = z.object({
  textDescriptions: z.array(z.string()).optional().describe('An array of text descriptions of the surroundings.'),
});

// A simplified output schema that only generates the core text-based analysis.
const SimpleReportOutputSchema = z.object({
    environmentAnalysis: z.object({
        riskAssessment: z.string().describe("A brief, 1-2 sentence summary of the primary environmental risks."),
    }),
    actionPlan: z.array(z.object({
        icon: z.enum(['ShieldCheck', 'Droplets', 'HeartPulse', 'Utensils', 'Phone', 'LocateFixed', 'Move', 'Home', 'Wind']),
        recommendation: z.string().describe("A concise, actionable recommendation."),
    })).max(5).describe("A prioritized list of up to 5 survival recommendations."),
});


// The single, simplified flow for text-only analysis.
const textOnlyAnalysisFlow = ai.defineFlow(
  {
    name: 'textOnlyAnalysisFlow',
    inputSchema: SimpleTextInputSchema,
    outputSchema: SimpleReportOutputSchema,
  },
  async (input) => {
    const prompt = `Based on the following text descriptions, provide a 1-2 sentence risk assessment and a prioritized list of 3-5 actionable recommendations. Focus on clarity and immediate safety. Format the output as a JSON object with 'environmentAnalysis' and 'actionPlan' keys.

Descriptions:
${input.textDescriptions?.join('\n') || 'No text provided.'}`;

    const llmResponse = await ai.generate({
      model: FAST_MODEL,
      prompt: prompt,
      output: { schema: SimpleReportOutputSchema },
      config: {
        safetySettings: [{ category: 'HARM_CATEGORY_DANGEROUS_CONTENT', threshold: 'BLOCK_NONE' }],
      },
    });

    // Correctly access the structured output from the model's response.
    const output = llmResponse.output;
    if (!output) {
      throw new Error('Text-only analysis model failed to return valid data.');
    }
    return output;
  }
);

/**
 * Main function to generate the analysis report.
 * This version is simplified to be fast and reliable.
 * @param userInput The raw data from the user (only text will be used).
 * @returns A promise that resolves with the final (partially mocked) dashboard data.
 */
export async function generateAnalysisReport(userInput: { textDescriptions?: string[] }): Promise<FinalReportOutput> {
  console.log('Starting simplified text-only analysis...');

  try {
    const simpleReport = await textOnlyAnalysisFlow({ textDescriptions: userInput.textDescriptions });

    // Create a complete, valid report by combining the AI-generated parts
    // with a static, default resource dashboard.
    const finalReport: FinalReportOutput = {
      ...simpleReport,
      resourceDashboard: {
        // This is a static mock to ensure the UI doesn't break.
        water: { status: 'Sufficient', forecastHours: 72, percentage: 100 },
        food: { status: 'Sufficient', forecastHours: 72, percentage: 100 },
        deviceBattery: { status: 'Sufficient', forecastHours: 72, percentage: 100 },
      },
      environmentAnalysis: {
        ...simpleReport.environmentAnalysis,
        // Add placeholder for the photo, as it's not analyzed in this mode
        referencePhoto: undefined,
      }
    };

    console.log('Simplified report generated successfully.');
    return finalReport;

  } catch (error: any) {
    console.error('Simplified analysis pipeline failed:', error.message);
    throw new Error(`Report generation failed. Details: ${error.message}`);
  }
}