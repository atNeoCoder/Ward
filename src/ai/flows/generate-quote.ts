
'use server';

/**
 * @fileOverview A simple Genkit flow to generate an inspirational quote.
 * This is used for basic AI connectivity testing.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';

const QuoteOutputSchema = z.object({
  quote: z.string().describe('The generated inspirational quote.'),
  author: z.string().describe('The author of the quote (can be "Anonymous").'),
});

export type QuoteOutput = z.infer<typeof QuoteOutputSchema>;

const quotePrompt = ai.definePrompt({
  name: 'quotePrompt',
  output: { schema: QuoteOutputSchema },
  prompt: `Generate a short, powerful, inspirational quote about survival, resilience, or hope.`,
});


export async function generateQuote(): Promise<QuoteOutput> {
  const llmResponse = await quotePrompt({}, { model: 'googleai/gemini-2.5-flash-lite-preview-06-17' });
  return llmResponse.output()!;
}
