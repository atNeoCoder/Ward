/**
 * @fileOverview Defines Zod schemas and TypeScript types for AI flows.
 * This file supports a multi-step AI process for reliability:
 * 1. Fact Extraction: A simple, reliable flow to get basic facts.
 * 2. Report Generation: A more complex flow that uses the facts to build the final report.
 */

import { z } from 'genkit';
import type { SimulationResults } from '@/services/simulation';

// Base schema for a photo URI and its MIME type.
const PhotoSchema = z.object({
  uri: z.string().describe("A photo as a data URI (data:<mimetype>;base64,<encoded_data>)."),
  mimeType: z.string().describe("The MIME type of the photo (e.g., 'image/jpeg')."),
});
export type Photo = z.infer<typeof PhotoSchema>;

// STEP 1: Fact Extraction Schemas
// Input for the first, simple AI call.
export const FactExtractionInputSchema = z.object({
  photos: z.array(PhotoSchema).optional().describe("Array of photo objects."),
  videoDataUris: z.array(z.string()).optional().describe("Array of video data URIs."),
  voiceMemos: z.array(z.string()).optional().describe("Array of transcribed voice memos."),
  textDescriptions: z.array(z.string()).optional().describe("Array of text descriptions."),
});
export type FactExtractionInput = z.infer<typeof FactExtractionInputSchema>;

// Output of the first, simple AI call. This is a flat, simple structure for reliability.
export const ExtractedFactsSchema = z.object({
  riskAssessment: z.string().describe("A brief, 1-2 sentence summary of primary environmental risks."),
  referencePhoto: PhotoSchema.optional().describe("The single most informative photo to use for analysis."),
  highRiskZone: z.object({
    reason: z.string().describe("Why this area is high-risk (e.g., 'Unstable Rubble')."),
    box: z.object({ x1: z.number(), y1: z.number(), x2: z.number(), y2: z.number() }),
  }).optional().describe("Bounding box for the most dangerous area in the reference photo."),
  safeZone: z.object({
    reason: z.string().describe("Why this area is relatively safe (e.g., 'Clear, Stable Ground')."),
    box: z.object({ x1: z.number(), y1: z.number(), x2: z.number(), y2: z.number() }),
  }).optional().describe("Bounding box for the safest area in the reference photo."),
});
export type ExtractedFacts = z.infer<typeof ExtractedFactsSchema>;


// STEP 2: Final Report Generation Schemas
// Input for the second, more complex AI call.
export const FinalReportInputSchema = z.object({
  facts: ExtractedFactsSchema.describe("The structured facts extracted from the first AI call."),
  simulation: z.custom<SimulationResults>().describe("The pre-computed results from the simulation engine."),
});
export type FinalReportInput = z.infer<typeof FinalReportInputSchema>;

// The final, structured output for the Survival Dashboard.
export const FinalReportOutputSchema = z.object({
  resourceDashboard: z.object({
    water: z.object({ status: z.enum(['Sufficient', 'Moderate', 'Critical', 'Depleted']), forecastHours: z.number(), percentage: z.number() }).optional(),
    food: z.object({ status: z.enum(['Sufficient', 'Moderate', 'Critical', 'Depleted']), forecastHours: z.number(), percentage: z.number() }).optional(),
    deviceBattery: z.object({ status: z.enum(['Sufficient', 'Moderate', 'Critical', 'Depleted']), forecastHours: z.number(), percentage: z.number() }).optional(),
  }),
  environmentAnalysis: ExtractedFactsSchema, // Reuse the facts schema for this part of the report.
  actionPlan: z.array(z.object({
    icon: z.enum(['ShieldCheck', 'Droplets', 'HeartPulse', 'Utensils', 'Phone', 'LocateFixed', 'Move', 'Home', 'Wind']),
    recommendation: z.string(),
  })).max(5).describe("A prioritized list of up to 5 survival recommendations."),
});
export type FinalReportOutput = z.infer<typeof FinalReportOutputSchema>;