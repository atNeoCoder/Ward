
'use server';

/**
 * @fileOverview This file defines the Genkit flow for generating a survival report based on user-provided data.
 * It includes a fallback mechanism to switch between online and offline models if one fails.
 *
 * @exports generateSurvivalReport - A function that triggers the survival report generation flow.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';
import { 
  SurvivalReportInputSchema, 
  SurvivalReportOutputSchema,
  type SurvivalReportInput,
  type SurvivalReportOutput
} from '@/ai/schemas';

const ONLINE_MODEL = 'googleai/gemini-1.5-flash-latest';
const OFFLINE_MODEL = 'googleai/gemini-1.0-pro-vision-latest'; // Corrected fallback model

// Internal schema that includes the model name for the flow
const FlowInputSchema = SurvivalReportInputSchema.extend({
  model: z.string(),
});
type FlowInput = z.infer<typeof FlowInputSchema>;


/**
 * Generates a survival report using the user-selected model with an automatic fallback.
 * If the preferred model fails, it tries the other one.
 * @param input The survival data (photos, text, etc.).
 * @param isOnline A boolean indicating if the user's preferred mode is online.
 * @returns A promise that resolves with the generated survival report.
 * @throws An error if both models fail.
 */
export async function generateSurvivalReport(input: SurvivalReportInput, isOnline: boolean): Promise<SurvivalReportOutput> {
  const primaryModel = isOnline ? ONLINE_MODEL : OFFLINE_MODEL;
  const fallbackModel = isOnline ? OFFLINE_MODEL : ONLINE_MODEL;

  try {
    console.log(`Attempting to generate report with primary model: ${primaryModel}`);
    const flowInput: FlowInput = { ...input, model: primaryModel };
    return await generateSurvivalReportFlow(flowInput);
  } catch (primaryError: any) {
    console.warn(`Primary model (${primaryModel}) failed. Error:`, primaryError.message);
    console.log(`Attempting fallback with model: ${fallbackModel}`);

    try {
      const flowInput: FlowInput = { ...input, model: fallbackModel };
      return await generateSurvivalReportFlow(flowInput);
    } catch (fallbackError: any) {
      console.error(`Fallback model (${fallbackModel}) also failed. Error:`, fallbackError.message);
      // Re-throwing the original error might be more informative for some cases (e.g. rate limits)
      // Or we can throw a new, more comprehensive error.
      throw new Error(`All AI models failed. Primary error: ${primaryError.message}. Fallback error: ${fallbackError.message}`);
    }
  }
}

const survivalReportPrompt = ai.definePrompt({
  name: 'survivalReportPrompt',
  input: { schema: SurvivalReportInputSchema }, // The prompt itself doesn't need the model name
  output: { schema: SurvivalReportOutputSchema },
  prompt: `You are a survival expert. Analyze the following information to generate a survival report. The provided data (photos, videos, texts) is in chronological order. It is crucial to analyze this data as a timeline to understand the dynamics of the situation (e.g., rising water levels, approaching threats, changes in environment).

{{#if photoDataUris}}
Photos (in chronological order):
{{#each photoDataUris}}
{{media url=this}}
{{/each}}
{{/if}}

{{#if videoDataUris}}
Videos (in chronological order):
{{#each videoDataUris}}
{{media url=this}}
{{/each}}
{{/if}}

{{#if voiceMemos}}
Voice Memos (in chronological order):
{{#each voiceMemos}}
{{{this}}}
{{/each}}
{{/if}}

{{#if textDescriptions}}
Text Descriptions (in chronological order):
{{#each textDescriptions}}
{{{this}}}
{{/each}}
{{/if}}

Based on the provided data, analyze the situation's dynamics and generate the following sections:
- Resource Forecasts: What resources are available, and how might their availability change over time?
- Environmental Risk Assessments: What are the risks, and are they increasing or decreasing?
- Survival Recommendations: Provide actionable steps, prioritizing immediate threats identified from the data's chronological progression.`,
});

const generateSurvivalReportFlow = ai.defineFlow(
  {
    name: 'generateSurvivalReportFlow',
    inputSchema: FlowInputSchema,
    outputSchema: SurvivalReportOutputSchema,
  },
  async (flowInput) => {
    const { model, ...promptInput } = flowInput;
    const { output } = await survivalReportPrompt(promptInput, { model });
    return output!;
  }
);
