'use server';
/**
 * @fileOverview A Genkit flow for generating professional educational illustrations.
 *
 * - generateImage - A function that generates an image from a descriptive prompt.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';

const GenerateImageInputSchema = z.object({
  prompt: z.string().describe('The descriptive prompt for the image generation.'),
});

export async function generateImage(input: { prompt: string }): Promise<string> {
  const { media } = await ai.generate({
    model: 'googleai/imagen-4.0-fast-generate-001',
    prompt: `A professional educational illustration for a textbook or classroom poster. Style: Clean, clear, academic, and detailed. Context: Zambian education system. Subject: ${input.prompt}`,
  });

  if (!media) {
    throw new Error('No image was generated');
  }

  return media.url;
}
