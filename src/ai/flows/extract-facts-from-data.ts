
'use server';

/**
 * @fileOverview This file defines the Genkit flow for extracting structured facts from user-provided data.
 * It serves as the primary data analysis engine before running simulations or generating final reports.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';
import { SurvivalReportInputSchema, ExtractedFactsSchema } from '@/ai/schemas';
import type { SurvivalReportInput, ExtractedFacts } from '@/ai/schemas';


const AI_MODEL = 'googleai/gemini-1.5-flash-latest';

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

Based *only* on the data provided, extract the facts and format them according to the JSON schema. Crucially, also populate the 'photoDataUris' field in your output with the same URIs provided in the input, so the final report knows which photos were used. If a piece of information is not present, omit the field. For numerical estimations (like water or food), provide a reasonable estimate if possible, otherwise omit the field. For battery, only estimate if a phone screen is clearly visible or the user mentions it.`,
});

/**
 * Processes the user's data package to extract a structured set of facts.
 * @param input The survival data (photos, text, etc.).
 * @returns A promise that resolves with the extracted facts.
 */
export async function extractFactsFromData(input: SurvivalReportInput): Promise<ExtractedFacts> {
  console.log(`Attempting to extract facts with model: ${AI_MODEL}`);
  
  try {
    const llmResponse = await factExtractionPrompt(input, { model: AI_MODEL });
    const output = llmResponse.output;

    if (!output) {
      console.error("Fact extraction returned a null or undefined output.");
      throw new Error("AI model failed to return structured facts.");
    }
    
    // Ensure the original photo URIs are passed through, as the model might forget.
    if (!output.photoDataUris && input.photoDataUris) {
        output.photoDataUris = input.photoDataUris;
    }
    
    console.log("Successfully extracted facts:", JSON.stringify(output, null, 2));
    return output;
  } catch (error: any) {
    console.error("Error during fact extraction flow:", error.message);
    throw new Error(`Fact extraction failed: ${error.message}`);
  }
}
