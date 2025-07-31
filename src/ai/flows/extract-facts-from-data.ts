'use server';

/**
 * @fileOverview This file defines the unified Genkit flow for generating the complete survival dashboard.
 * It takes raw user data and pre-calculated simulation results to generate a comprehensive report
 * in a single, efficient AI call.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';
import { AnalysisInputSchema, FinalReportOutputSchema } from '@/ai/schemas';
import type { AnalysisInput, FinalReportOutput } from '@/ai/schemas';
import { UNIFIED_ANALYSIS_PROMPT } from '../prompts/unifiedAnalysisPrompt';

const PRIMARY_MODEL = 'googleai/gemini-1.5-flash-latest';
const FALLBACK_MODEL = 'googleai/gemini-2.5-flash-lite-preview-06-17';

// Internal schema that includes the model name for the flow
const FlowInputSchema = AnalysisInputSchema.extend({
  model: z.string(),
});
type FlowInput = z.infer<typeof FlowInputSchema>;

const unifiedAnalysisPrompt = ai.definePrompt({
  name: 'unifiedAnalysisPrompt',
  input: { schema: AnalysisInputSchema },
  output: { schema: FinalReportOutputSchema },
  config: {
    safetySettings: [
        { category: 'HARM_CATEGORY_DANGEROUS_CONTENT', threshold: 'BLOCK_NONE' },
    ],
  },
  prompt: UNIFIED_ANALYSIS_PROMPT,
});

const unifiedAnalysisFlow = ai.defineFlow(
    {
      name: 'unifiedAnalysisFlow',
      inputSchema: FlowInputSchema,
      outputSchema: FinalReportOutputSchema,
    },
    async (flowInput) => {
      const { model, ...promptInput } = flowInput;
      const llmResponse = await unifiedAnalysisPrompt(promptInput, { model });
      const output = llmResponse.output;
  
      if (!output) {
        throw new Error("AI model failed to return a valid report structure.");
      }

      // Defensive coding: Ensure all top-level keys exist, but without noisy logs.
      if (!output.resourceDashboard) {
        output.resourceDashboard = {}; // Add default empty object
      }
      if (!output.environmentAnalysis) {
        output.environmentAnalysis = { riskAssessment: "No analysis available." };
      }
      if (!output.actionPlan) {
        output.actionPlan = [];
      }
      
      // Defensive coding: Ensure referencePhoto is set if photos were provided, as the model might forget.
      if (!output.environmentAnalysis.referencePhoto && promptInput.photos && promptInput.photos.length > 0) {
          output.environmentAnalysis.referencePhoto = promptInput.photos[0];
      }
  
      console.log("Unified analysis report generated successfully with model:", model);
      return output;
    }
  );
  
/**
 * Generates the final survival dashboard report in a single, efficient call.
 * @param input The combined user data and simulation results.
 * @returns A promise that resolves with the structured dashboard data.
 */
export async function generateAnalysisReport(input: AnalysisInput): Promise<FinalReportOutput> {
  try {
    console.log(`Attempting unified analysis with primary model: ${PRIMARY_MODEL}`);
    return await unifiedAnalysisFlow({ ...input, model: PRIMARY_MODEL });
  } catch (primaryError: any) {
    console.warn(`Primary model (${PRIMARY_MODEL}) failed. Attempting fallback.`);
    console.log(`Attempting fallback with model: ${FALLBACK_MODEL}`);

    try {
        return await unifiedAnalysisFlow({ ...input, model: FALLBACK_MODEL });
    } catch (fallbackError: any) {
        console.error(`Fallback model (${FALLBACK_MODEL}) also failed. Error:`, fallbackError.message);
        throw new Error(`Report generation failed on all models. Primary error: ${primaryError.message}. Fallback error: ${fallbackError.message}`);
    }
  }
}
