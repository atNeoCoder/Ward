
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

const PRIMARY_MODEL = 'googleai/gemini-1.5-flash-latest';
const FALLBACK_MODEL = 'googleai/gemini-1.5-pro-latest';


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
  prompt: `You are an expert survival strategist and data analyst. Your task is to synthesize two data sources: a package of multi-modal data from a user in a potential survival scenario, and the pre-computed results of a Monte Carlo simulation. Generate a structured JSON output for a "Survival Dashboard".

**Data Source 1: User-Provided Raw Data (Chronological)**
This data provides the ground truth of the user's situation.
{{#if photos}}
Photos:
{{#each photos}}
{{media url=this.uri contentType=this.mimeType}}
{{/each}}
{{/if}}
{{#if videoDataUris}}
Videos:
{{#each videoDataUris}}
{{media url=this}}
{{/each}}
{{/if}}
{{#if textDescriptions}}
Text Descriptions:
{{#each textDescriptions}}
"{{{this}}}"
{{/each}}
{{/if}}

**Data Source 2: Pre-Computed Simulation Results**
This data provides a forecast of resource longevity.
\`\`\`json
{{{json simulation}}}
\`\`\`

**Your Comprehensive Task:**

1.  **Analyze Raw Data:** First, internally analyze all the user-provided data to understand the environment, identify resources, count individuals, note injuries, and assess potential risks.

2.  **Fill the 'resourceDashboard'**:
    *   Use the \`simulation.water.forecastHours\` and the original \`simulation.water.percentage\` to fill the 'water' card.
    *   Set the 'status' based on the percentage: >60% 'Sufficient', 20-60% 'Moderate', 1-19% 'Critical', 0% 'Depleted'.
    *   Do the same for 'food' and 'deviceBattery' using their respective simulation data.

3.  **Fill the 'environmentAnalysis'**:
    *   Based on your analysis of the raw data, write a 1-2 sentence \`riskAssessment\`.
    *   Set the \`referencePhoto\` to the **first** photo object provided in the input (\`photos[0]\`).
    *   Using that first photo as a reference, identify the single MOST dangerous area. Create a 'highRiskZone' object with a normalized bounding box and a brief 'reason'.
    *   Using that same photo, identify the single SAFEST area. Create a 'safeZone' object with a normalized bounding box and 'reason'.
    *   If no clear zones can be identified, omit these zone fields.

4.  **Create the 'actionPlan'**:
    *   Synthesize everything—your analysis of the raw data AND the simulation results—to generate a prioritized list of up to 5 of the MOST IMPORTANT survival actions.
    *   Prioritize immediate threats from the raw data, the \`simulation.mostCriticalResource\`, and any injuries.
    *   For each action, select the most appropriate 'icon' from the provided enum.
    *   Recommendations must be concise and direct.

Generate the complete JSON output according to the schema.
`,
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
      
      // Defensive coding: Ensure referencePhoto is set if the model forgets, using the original input.
      if (!output.environmentAnalysis.referencePhoto && promptInput.photos && promptInput.photos.length > 0) {
          console.warn("AI model did not return a referencePhoto. Manually setting it from input.");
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
    console.warn(`Primary model (${PRIMARY_MODEL}) failed for unified analysis. Error:`, primaryError.message);
    console.log(`Attempting fallback with model: ${FALLBACK_MODEL}`);

    try {
        return await unifiedAnalysisFlow({ ...input, model: FALLBACK_MODEL });
    } catch (fallbackError: any) {
        console.error(`Fallback model (${FALLBACK_MODEL}) also failed. Error:`, fallbackError.message);
        throw new Error(`Report generation failed on all models. Primary error: ${primaryError.message}. Fallback error: ${fallbackError.message}`);
    }
  }
}

    