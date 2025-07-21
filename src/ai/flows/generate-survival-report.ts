
'use server';

/**
 * @fileOverview This file defines the Genkit flow for generating a survival report based on user-provided data.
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


// Internal schema that includes the model name for the flow
const FlowInputSchema = SurvivalReportInputSchema.extend({
  model: z.string(),
});
type FlowInput = z.infer<typeof FlowInputSchema>;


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
