'use server';

/**
 * @fileOverview This file defines the Genkit flow for extracting structured facts from user-provided data.
 * It serves as the primary data analysis engine before running simulations or generating final reports.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';
import type { SurvivalReportInput } from '@/ai/schemas';

const AI_MODEL = 'googleai/gemini-1.5-flash-latest';

// Defines the structured data we expect the AI to extract.
export const ExtractedFactsSchema = z.object({
    identifiedObjects: z.array(z.string()).optional().describe("List of key objects identified in photos/videos (e.g., 'water bottle', 'first-aid kit', 'canned food', 'knife')."),
    environmentalConditions: z.object({
        setting: z.string().optional().describe("The general environment (e.g., 'forest', 'urban ruins', 'flooded area', 'collapsed building')."),
        temperatureCelsius: z.number().optional().describe("Estimated ambient temperature in Celsius."),
        weather: z.string().optional().describe("Observed weather conditions (e.g., 'rainy', 'sunny', 'snowing', 'high winds')."),
        timeOfDay: z.string().optional().describe("Estimated time of day (e.g., 'day', 'night', 'dusk').")
    }).optional(),
    persons: z.object({
        count: z.number().optional().describe("Total number of people observed."),
        injuries: z.array(z.string()).optional().describe("List of observed injuries (e.g., 'laceration on arm', 'burns', 'unconscious').")
    }).optional(),
    potentialRisks: z.array(z.string()).optional().describe("List of potential immediate risks (e.g., 'rising water', 'unstable structure', 'wild animal nearby', 'exposed wiring')."),
    availableResources: z.object({
        waterLiters: z.number().optional().describe("Estimated quantity of available water in liters."),
        foodCalories: z.number().optional().describe("Estimated total quantity of available food in calories."),
        shelterQuality: z.string().optional().describe("Quality of available shelter ('none', 'poor', 'adequate', 'good')."),
        deviceBatteryPercent: z.number().optional().describe("Estimated remaining battery percentage of the user's device, if visible or mentioned.")
    }).optional(),
});

export type ExtractedFacts = z.infer<typeof ExtractedFactsSchema>;


const factExtractionPrompt = ai.definePrompt({
  name: 'factExtractionPrompt',
  input: { schema: z.custom<SurvivalReportInput>() },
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

Based *only* on the data provided, extract the facts and format them according to the JSON schema. If a piece of information is not present, omit the field. For numerical estimations (like water or food), provide a reasonable estimate if possible, otherwise omit the field. For battery, only estimate if a phone screen is clearly visible or the user mentions it.`,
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
    
    console.log("Successfully extracted facts:", output);
    return output;
  } catch (error: any) {
    console.error("Error during fact extraction flow:", error.message);
    throw new Error(`Fact extraction failed: ${error.message}`);
  }
}
