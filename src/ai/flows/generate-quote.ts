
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
  prompt: `Generate a short, powerful, and abstract inspirational quote about human resilience, endurance, or the will to survive.

The quote should be universally applicable and avoid giving specific advice, so as not to be unhelpful or offensive to someone in a real crisis. The tone should be hopeful but grounded.

To make the quote more profound and less generic, try to use a powerful metaphor from nature, geology, or the cosmos. For example, liken resilience to a star forged in darkness, a river carving through stone, or a seed sprouting in volcanic ash.

Avoid common cliches. Strive for originality and poetic depth.`,
});


export async function generateQuote(): Promise<QuoteOutput> {
  const llmResponse = await quotePrompt({}, { model: 'googleai/gemini-2.5-flash-lite-preview-06-17' });
  return llmResponse.output!;
}
