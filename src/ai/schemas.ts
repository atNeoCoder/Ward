/**
 * @fileOverview This file defines the shared Zod schemas and TypeScript types for the AI flows.
 * It allows client and server components to share the same data structures without
 * violating 'use server' constraints.
 */

import { z } from 'genkit';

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


// Schemas for the survival report generation flow
export const SurvivalReportInputSchema = z.object({
  photoDataUris: z
    .array(z.string())
    .optional()
    .describe(
      "An array of photos of the surroundings, as data URIs that must include a MIME type and use Base64 encoding. Expected format: 'data:<mimetype>;base64,<encoded_data>'."
    ),
  videoDataUris: z
    .array(z.string())
    .optional()
    .describe(
      "An array of videos of the surroundings, as data URIs that must include a MIME type and use Base64 encoding. Expected format: 'data:<mimetype>;base64,<encoded_data>'."
    ),
  voiceMemos: z.array(z.string()).optional().describe('An array of voice memos as text.'),
  textDescriptions: z.array(z.string()).optional().describe('An array of text descriptions of the surroundings.'),
});

export type SurvivalReportInput = z.infer<typeof SurvivalReportInputSchema>;

export const SurvivalReportOutputSchema = z.object({
  resourceForecasts: z.string().optional().describe('Forecasts of available resources.'),
  environmentalRiskAssessments: z.string().optional().describe('Assessments of environmental risks.'),
  survivalRecommendations: z.string().optional().describe('Actionable survival recommendations.'),
  distressSignalBroadcasted: z.string().optional().describe('A confirmation message if the short-range distress signal was activated.'),
});

export type SurvivalReportOutput = z.infer<typeof SurvivalReportOutputSchema>;
