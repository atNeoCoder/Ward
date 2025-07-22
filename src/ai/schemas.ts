
/**
 * @fileOverview This file defines the shared Zod schemas and TypeScript types for the AI flows.
 * It allows client and server components to share the same data structures without
 * violating 'use server' constraints.
 */

import { z } from 'genkit';
// We need to import the types directly to avoid circular dependencies
// but allow Zod to use the schemas for validation.
import type { SimulationResults } from '@/services/simulation';


// Schemas for the distress signal service
export const DistressSignalInputSchema = z.object({
  photoDataUri: z
    .string()
    .optional()
    .describe(
      "A photo of the surroundings, as a data URI."
    ),
  videoDataUri: z
    .string()
    .optional()
    .describe('A video of the surroundings as a data URI.'),
  voiceDataUri: z
    .string()
    .optional()
    .describe('A voice memo as a data URI.'),
  textDescription: z
    .string()
    .optional()
    .describe('A text description.'),
});
export type DistressSignalInput = z.infer<typeof DistressSignalInputSchema>;

export const DistressSignalOutputSchema = z.object({
  success: z.boolean(),
  confirmationId: z.string(),
  message: z.string(),
});
export type DistressSignalOutput = z.infer<typeof DistressSignalOutputSchema>;


const PhotoSchema = z.object({
  uri: z.string().describe("A photo as a data URI that must include a MIME type and use Base64 encoding. Expected format: 'data:<mimetype>;base64,<encoded_data>'."),
  mimeType: z.string().describe("The MIME type of the photo (e.g., 'image/jpeg')."),
});
export type Photo = z.infer<typeof PhotoSchema>;


// Schemas for the survival report generation flow
export const SurvivalReportInputSchema = z.object({
  photos: z.array(PhotoSchema).optional().describe("An array of photo objects, each with a URI and MIME type."),
  videoDataUris: z
    .array(z.string())
    .optional()
    .describe(
      "An array of videos of the surroundings, as data URIs that must include a MIME type and use Base64 encoding. Expected format: 'data:<mimetype>;base64,<encoded_data>'."
    ),
  voiceMemos: z.array(z.string()).optional().describe('An array of transcribed voice memos.'),
  textDescriptions: z.array(z.string()).optional().describe('An array of text descriptions of the surroundings.'),
});

export type SurvivalReportInput = z.infer<typeof SurvivalReportInputSchema>;


// Defines the structured data we expect the AI to extract from the user's initial data.
export const ExtractedFactsSchema = z.object({
    photos: z.array(PhotoSchema).optional().describe("The original photo objects provided by the user."),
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


// Combined input schema for the final report generator
export const FinalReportInputSchema = z.object({
  facts: ExtractedFactsSchema,
  simulation: z.custom<SimulationResults>(),
});
export type FinalReportInput = z.infer<typeof FinalReportInputSchema>;


// This is the full, structured output schema for the Survival Dashboard.
export const FinalReportOutputSchema = z.object({
    resourceDashboard: z.object({
        water: z.object({
            status: z.enum(['Sufficient', 'Moderate', 'Critical', 'Depleted']),
            forecastHours: z.number().describe("Estimated hours until depletion."),
            percentage: z.number().min(0).max(100).describe("Remaining percentage."),
        }).optional(),
        food: z.object({
            status: z.enum(['Sufficient', 'Moderate', 'Critical', 'Depleted']),
            forecastHours: z.number().describe("Estimated hours until depletion."),
            percentage: z.number().min(0).max(100).describe("Remaining percentage."),
        }).optional(),
        deviceBattery: z.object({
            status: z.enum(['Sufficient', 'Moderate', 'Critical', 'Depleted']),
            forecastHours: z.number().describe("Estimated hours until depletion."),
            percentage: z.number().min(0).max(100).describe("Remaining percentage."),
        }).optional(),
    }),
    environmentAnalysis: z.object({
        riskAssessment: z.string().describe("A brief, 1-2 sentence summary of the primary environmental risks."),
        referencePhoto: PhotoSchema.optional().describe("The photo object used for bounding box analysis."),
        highRiskZone: z.object({
            reason: z.string().describe("Why this area is high-risk (e.g., 'Unstable Rubble')."),
            box: z.object({
                x1: z.number().min(0).max(1),
                y1: z.number().min(0).max(1),
                x2: z.number().min(0).max(1),
                y2: z.number().min(0).max(1),
            }).describe("Normalized coordinates [0,1] for a bounding box over the reference photo."),
        }).optional(),
        safeZone: z.object({
            reason: z.string().describe("Why this area is relatively safe (e.g., 'Clear, Stable Ground')."),
             box: z.object({
                x1: z.number().min(0).max(1),
                y1: z.number().min(0).max(1),
                x2: z.number().min(0).max(1),
                y2: z.number().min(0).max(1),
            }).describe("Normalized coordinates [0,1] for a bounding box over the reference photo."),
        }).optional(),
    }),
    actionPlan: z.array(z.object({
        icon: z.enum(['ShieldCheck', 'Droplets', 'HeartPulse', 'Utensils', 'Phone', 'LocateFixed', 'Move', 'Home', 'Wind']),
        recommendation: z.string().describe("A concise, actionable recommendation."),
    })).min(3).max(5).describe("A prioritized list of 3-5 survival recommendations."),
});
export type FinalReportOutput = z.infer<typeof FinalReportOutputSchema>;


// This schema is simplified. It's for the old, simple SOS report.
// The new system uses the FinalReportOutputSchema for its results.
export const SurvivalReportOutputSchema = z.object({
  resourceForecasts: z.string().optional().describe('Forecasts of available resources.'),
  environmentalRiskAssessments: z.string().optional().describe('Assessments of environmental risks.'),
  survivalRecommendations: z.string().optional().describe('Actionable survival recommendations.'),
  distressSignalBroadcasted: z.string().optional().describe('A confirmation message if the short-range distress signal was activated.'),
  dashboard: FinalReportOutputSchema.optional(),
});
export type SurvivalReportOutput = z.infer<typeof SurvivalReportOutputSchema>;
