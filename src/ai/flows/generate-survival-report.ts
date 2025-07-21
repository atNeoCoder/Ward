'use server';

/**
 * @fileOverview This file defines the Genkit flow for generating a survival report based on user-provided data.
 *
 * @exports generateSurvivalReport - A function that triggers the survival report generation flow.
 * @exports SurvivalReportInput - The input type for the generateSurvivalReport function.
 * @exports SurvivalReportOutput - The output type for the generateSurvivalReport function.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';

const SurvivalReportInputSchema = z.object({
  photoDataUris: z
    .array(z.string())
    .describe(
      "An array of photos of the surroundings, as data URIs that must include a MIME type and use Base64 encoding. Expected format: 'data:<mimetype>;base64,<encoded_data>'."
    ),
  voiceMemos: z.array(z.string()).describe('An array of voice memos as text.'),
  textDescriptions: z.array(z.string()).describe('An array of text descriptions of the surroundings.'),
});

export type SurvivalReportInput = z.infer<typeof SurvivalReportInputSchema>;

const SurvivalReportOutputSchema = z.object({
  resourceForecasts: z.string().describe('Forecasts of available resources.'),
  environmentalRiskAssessments: z.string().describe('Assessments of environmental risks.'),
  survivalRecommendations: z.string().describe('Actionable survival recommendations.'),
});

export type SurvivalReportOutput = z.infer<typeof SurvivalReportOutputSchema>;

export async function generateSurvivalReport(input: SurvivalReportInput): Promise<SurvivalReportOutput> {
  return generateSurvivalReportFlow(input);
}

const survivalReportPrompt = ai.definePrompt({
  name: 'survivalReportPrompt',
  input: { schema: SurvivalReportInputSchema },
  output: { schema: SurvivalReportOutputSchema },
  prompt: `You are a survival expert. Analyze the following information to generate a survival report.

Photos: {{#each photoDataUris}}{{media url=this}}{{#unless @last}}\n\n{{/unless}}{{/each}}

Voice Memos: {{#each voiceMemos}}{{{this}}}{{#unless @last}}\n\n{{/unless}}{{/each}}

Text Descriptions: {{#each textDescriptions}}{{{this}}}{{#unless @last}}\n\n{{/unless}}{{/each}}

Resource Forecasts:
Environmental Risk Assessments:
Survival Recommendations: `,
});

const generateSurvivalReportFlow = ai.defineFlow(
  {
    name: 'generateSurvivalReportFlow',
    inputSchema: SurvivalReportInputSchema,
    outputSchema: SurvivalReportOutputSchema,
  },
  async input => {
    const { output } = await survivalReportPrompt(input);
    return output!;
  }
);
