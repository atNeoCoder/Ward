'use server';

/**
 * @fileOverview This file defines the Genkit flow for generating a survival report based on user-provided data.
 *
 * @exports generateSurvivalReport - A function that triggers the survival report generation flow.
 * @exports SurvivalReportInput - The input type for the generateSurvivalReport function.
 * @exports SurvivalReportOutput - The output type for the generateSurvivalReport function.
 * @exports DistressSignalInputSchema - The Zod schema for the distress signal input.
 * @exports DistressSignalInput - The input type for the sendDistressSignal function.
 * @exports DistressSignalOutput - The output type for the sendDistressSignal function.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';

// Schema for the distress signal service
export const DistressSignalInputSchema = z.object({
  videoDataUri: z.string().describe('A video of the surroundings as a data URI.'),
  // In a real scenario, you'd also send location, user ID, etc.
});
export type DistressSignalInput = z.infer<typeof DistressSignalInputSchema>;

export const DistressSignalOutputSchema = z.object({
  success: z.boolean(),
  confirmationId: z.string(),
  message: z.string(),
});
export type DistressSignalOutput = z.infer<typeof DistressSignalOutputSchema>;


// Schemas for the survival report generation flow
const SurvivalReportInputSchema = z.object({
  photoDataUris: z
    .array(z.string())
    .optional()
    .describe(
      "An array of photos of the surroundings, as data URIs that must include a MIME type and use Base64 encoding. Expected format: 'data:<mimetype>;base64,<encoded_data>'."
    ),
  videoDataUris: z
    .array(z.string())
    .optional()
    .describe(
      "An array of videos of the surroundings, as data URIs that must include a MIME type and use Base64 encoding. Expected format: 'data:<mimetype>;base64,<encoded_data>'."
    ),
  voiceMemos: z.array(z.string()).optional().describe('An array of voice memos as text.'),
  textDescriptions: z.array(z.string()).optional().describe('An array of text descriptions of the surroundings.'),
});

export type SurvivalReportInput = z.infer<typeof SurvivalReportInputSchema>;

// Internal schema that includes the model name for the flow
const FlowInputSchema = SurvivalReportInputSchema.extend({
  model: z.string(),
});
type FlowInput = z.infer<typeof FlowInputSchema>;


const SurvivalReportOutputSchema = z.object({
  resourceForecasts: z.string().describe('Forecasts of available resources.'),
  environmentalRiskAssessments: z.string().describe('Assessments of environmental risks.'),
  survivalRecommendations: z.string().describe('Actionable survival recommendations.'),
});

export type SurvivalReportOutput = z.infer<typeof SurvivalReportOutputSchema>;

export async function generateSurvivalReport(input: SurvivalReportInput, isOnline: boolean): Promise<SurvivalReportOutput> {
  const model = isOnline ? 'googleai/gemini-1.5-flash-latest' : 'googleai/gemma-3n-4b-multimodal';
  const flowInput: FlowInput = { ...input, model };
  return generateSurvivalReportFlow(flowInput);
}

const survivalReportPrompt = ai.definePrompt({
  name: 'survivalReportPrompt',
  input: { schema: SurvivalReportInputSchema }, // The prompt itself doesn't need the model name
  output: { schema: SurvivalReportOutputSchema },
  prompt: `You are a survival expert. Analyze the following information to generate a survival report.

{{#if photoDataUris}}
Photos:
{{#each photoDataUris}}
{{media url=this}}
{{/each}}
{{/if}}

{{#if videoDataUris}}
Videos:
{{#each videoDataUris}}
{{media url=this}}
{{/each}}
{{/if}}

{{#if voiceMemos}}
Voice Memos:
{{#each voiceMemos}}
{{{this}}}
{{/each}}
{{/if}}

{{#if textDescriptions}}
Text Descriptions:
{{#each textDescriptions}}
{{{this}}}
{{/each}}
{{/if}}

Based on the provided data, generate the following sections:
- Resource Forecasts:
- Environmental Risk Assessments:
- Survival Recommendations:`,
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
