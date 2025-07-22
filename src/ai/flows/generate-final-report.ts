
'use server';

/**
 * @fileOverview This file defines the final Genkit flow for generating the complete survival dashboard.
 * It synthesizes raw data from the fact-extraction flow and processed data from the simulation engine
 * to create a comprehensive and actionable report for the user.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';
import { FinalReportInputSchema, FinalReportOutputSchema } from '@/ai/schemas';
import type { FinalReportInput, FinalReportOutput } from '@/ai/schemas';

const PRIMARY_MODEL = 'googleai/gemini-1.5-flash-latest';
const FALLBACK_MODEL = 'googleai/gemini-2.5-flash-lite-preview-06-17';

// Internal schema that includes the model name for the flow
const FlowInputSchema = FinalReportInputSchema.extend({
  model: z.string(),
});
type FlowInput = z.infer<typeof FlowInputSchema>;

const finalReportPrompt = ai.definePrompt({
  name: 'finalReportPrompt',
  input: { schema: FinalReportInputSchema },
  output: { schema: FinalReportOutputSchema },
  config: {
    safetySettings: [
        { category: 'HARM_CATEGORY_DANGEROUS_CONTENT', threshold: 'BLOCK_NONE' },
    ],
  },
  prompt: `You are an expert survival strategist and data analyst. Your task is to synthesize two data sources: a JSON object of extracted facts from the user's environment, and the results of a Monte Carlo simulation. Generate a structured JSON output for a "Survival Dashboard".

**Data Source 1: Extracted Facts**
\`\`\`json
{{{json facts}}}
\`\`\`

**Data Source 2: Simulation Results**
\`\`\`json
{{{json simulation}}}
\`\`\`

**Your Task:**

1.  **Fill the 'resourceDashboard'**:
    *   Use the \`simulation.resourceDepletion.water.percentage\` and \`simulation.resourceDepletion.water.medianHours\` to fill the 'water' card.
    *   Set the 'status' based on the percentage: >60% 'Sufficient', 20-60% 'Moderate', 1-19% 'Critical', 0% 'Depleted'.
    *   Do the same for 'food' and 'deviceBattery', if the data exists in the simulation results.

2.  **Fill the 'environmentAnalysis'**:
    *   Based on \`facts.potentialRisks\` and \`facts.environmentalConditions\`, write a 1-2 sentence \`riskAssessment\`.
    *   Set the \`referencePhoto\` to the first photo object in \`facts.photos\`.
    *   Identify the single MOST dangerous area in the reference photo. Create a 'highRiskZone' object with a normalized bounding box and a brief 'reason' (e.g., "Unstable Structure").
    *   Identify the single SAFEST area in the reference photo. Create a 'safeZone' object with a normalized bounding box and a 'reason' (e.g., "Clear of Debris").
    *   If no clear zones can be identified, omit these fields.

3.  **Create the 'actionPlan'**:
    *   Generate a prioritized list of 3-5 of the MOST IMPORTANT survival actions based on ALL available data.
    *   Prioritize immediate threats (\`facts.potentialRisks\`), critical resources (\`simulation.mostCriticalResource\`), and injuries (\`facts.persons.injuries\`).
    *   For each action, select the most appropriate 'icon' from the provided enum.
    *   Recommendations should be concise and direct (e.g., "Ration water immediately," "Find cover from rain," "Treat arm injury"). Example icons: 'Droplets' for water, 'HeartPulse' for injury, 'Home' for shelter, 'Wind' for bad weather.

**Key Photo for Environmental Analysis:**
Here is the first photo the user provided. Use this image as the primary reference for defining the bounding boxes for 'highRiskZone' and 'safeZone'.
{{#if facts.photos.[0]}}
{{media url=facts.photos.[0].uri contentType=facts.photos.[0].mimeType}}
{{/if}}

Generate the JSON output according to the schema.
`,
});


const generateFinalReportFlow = ai.defineFlow(
    {
      name: 'generateFinalReportFlow',
      inputSchema: FlowInputSchema,
      outputSchema: FinalReportOutputSchema,
    },
    async (flowInput) => {
      const { model, ...promptInput } = flowInput;
      const llmResponse = await finalReportPrompt(promptInput, { model });
      const output = llmResponse.output;
  
      if (!output) {
        throw new Error("AI model failed to return a valid report structure.");
      }
      
      // Ensure referencePhoto is set if photos were provided, as the model might forget to pass it through.
      if (!output.environmentAnalysis.referencePhoto && promptInput.facts.photos && promptInput.facts.photos.length > 0) {
          output.environmentAnalysis.referencePhoto = promptInput.facts.photos[0];
      }
  
      console.log("Final report generated successfully with model:", model);
      return output;
    }
  );
  

/**
 * Generates the final survival dashboard report.
 * @param input The combined facts and simulation results.
 * @returns A promise that resolves with the structured dashboard data.
 */
export async function generateFinalReport(input: FinalReportInput): Promise<FinalReportOutput> {
  try {
    console.log(`Attempting report generation with primary model: ${PRIMARY_MODEL}`);
    return await generateFinalReportFlow({ ...input, model: PRIMARY_MODEL });
  } catch (primaryError: any) {
    console.warn(`Primary model (${PRIMARY_MODEL}) failed for report generation. Error:`, primaryError.message);
    console.log(`Attempting fallback with model: ${FALLBACK_MODEL}`);

    try {
        return await generateFinalReportFlow({ ...input, model: FALLBACK_MODEL });
    } catch (fallbackError: any) {
        console.error(`Fallback model (${FALLBACK_MODEL}) also failed for report generation. Error:`, fallbackError.message);
        throw new Error(`Report generation failed on all models. Primary error: ${primaryError.message}. Fallback error: ${fallbackError.message}`);
    }
  }
}
