
'use server';

/**
 * @fileOverview This file defines the Genkit flow for extracting structured facts from user-provided data.
 * It serves as the primary data analysis engine before running simulations or generating final reports.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';
import { SurvivalReportInputSchema, ExtractedFactsSchema } from '@/ai/schemas';
import type { SurvivalReportInput, ExtractedFacts } from '@/ai/schemas';


const ONLINE_MODEL = 'googleai/gemini-1.5-flash-latest';
const FALLBACK_MODEL = 'googleai/gemini-2.5-flash-lite-preview-06-17';

// Internal schema that includes the model name for the flow
const FlowInputSchema = SurvivalReportInputSchema.extend({
  model: z.string(),
});
type FlowInput = z.infer<typeof FlowInputSchema>;


const factExtractionPrompt = ai.definePrompt({
  name: 'factExtractionPrompt',
  input: { schema: SurvivalReportInputSchema },
  output: { schema: ExtractedFactsSchema },
  config: {
    safetySettings: [
        {
            category: 'HARM_CATEGORY_DANGEROUS_CONTENT',
            threshold: 'BLOCK_NONE',
        },
    ],
  },
  prompt: `You are an expert reconnaissance AI. Your task is to meticulously analyze the provided multi-modal data (images, videos, text) from a survival scenario and extract a structured JSON object of facts. Be objective and only report what you can reasonably infer from the data. Do not editorialize or provide recommendations.

Data is provided chronologically. Analyze it as a sequence of events.

{{#if photos}}
Photos (in chronological order):
{{#each photos}}
{{media url=this.uri contentType=this.mimeType}}
{{/each}}
{{/if}}

{{#if videoDataUris}}
Videos (in chronological order):
{{#each videoDataUris}}
{{media url=this}}
{{/each}}
{{/if}}

{{#if voiceMemos}}
Transcribed Voice Memos (in chronological order):
{{#each voiceMemos}}
"{{{this}}}"
{{/each}}
{{/if}}

{{#if textDescriptions}}
Text Descriptions (in chronological order):
{{#each textDescriptions}}
"{{{this}}}"
{{/each}}
{{/if}}

Based *only* on the data provided, extract the facts and format them according to the JSON schema. Crucially, also populate the 'photos' field in your output with the same URI and mimeType data provided in the input, so the final report knows which photos were used. If a piece of information is not present, omit the field. For numerical estimations (like water or food), provide a reasonable estimate if possible, otherwise omit the field. For battery, only estimate if a phone screen is clearly visible or the user mentions it.`,
});

const factExtractionFlow = ai.defineFlow(
  {
    name: 'factExtractionFlow',
    inputSchema: FlowInputSchema,
    outputSchema: ExtractedFactsSchema,
  },
  async (flowInput) => {
    const { model, ...promptInput } = flowInput;
    
    const llmResponse = await factExtractionPrompt(promptInput, { model });
    const output = llmResponse.output;

    if (!output) {
      console.error("Fact extraction returned a null or undefined output.");
      throw new Error("AI model failed to return structured facts.");
    }
    
    // Always overwrite the photos in the output with the original, valid data URIs from the input.
    // This prevents the model from returning malformed or partial URIs.
    if (promptInput.photos) {
      output.photos = promptInput.photos;
    }
    
    console.log("Successfully extracted facts with model:", model);
    return output;
  }
);


/**
 * Processes the user's data package to extract a structured set of facts, with a fallback model.
 * @param input The survival data (photos, text, etc.).
 * @returns A promise that resolves with the extracted facts.
 */
export async function extractFactsFromData(input: SurvivalReportInput): Promise<ExtractedFacts> {
  try {
    console.log(`Attempting fact extraction with primary model: ${ONLINE_MODEL}`);
    return await factExtractionFlow({ ...input, model: ONLINE_MODEL });
  } catch (primaryError: any) {
    console.warn(`Primary model (${ONLINE_MODEL}) failed for fact extraction. Error:`, primaryError.message);
    console.log(`Attempting fallback with model: ${FALLBACK_MODEL}`);

    try {
      return await factExtractionFlow({ ...input, model: FALLBACK_MODEL });
    } catch (fallbackError: any)
    {
      console.error(`Fallback model (${FALLBACK_MODEL}) also failed. Error:`, fallbackError.message);
      throw new Error(`Fact extraction failed on all models. Primary error: ${primaryError.message}. Fallback error: ${fallbackError.message}`);
    }
  }
}
