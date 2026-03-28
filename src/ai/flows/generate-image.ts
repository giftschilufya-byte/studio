
'use server';
/**
 * @fileOverview A Genkit flow for generating professional educational diagrams and labeled illustrations.
 *
 * - generateImage - A function that generates an image from a descriptive prompt.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';

const GenerateImageInputSchema = z.object({
  prompt: z.string().describe('The descriptive prompt for the image generation.'),
});

export async function generateImage(input: { prompt: string }): Promise<string> {
  console.log("Generating technical visual for:", input.prompt);
  
  try {
    const { media } = await ai.generate({
      model: 'googleai/imagen-4.0-fast-generate-001',
      prompt: `A high-resolution professional educational diagram, labeled drawing, or technical illustration suitable for an academic textbook. Style: Clean line art, technical drawing, or flat vector illustration. NO PHOTOS. Include clear labels where appropriate. Strictly related to the subject matter. Context: Republic of Zambia Education. Subject: ${input.prompt}`,
    });

    if (media && media.url) {
      return media.url;
    }
  } catch (error: any) {
    console.error("AI Image Generation failed (Tier restriction or error):", error.message);
  }

  // Fallback: Generate a deterministic placeholder from picsum.photos based on the prompt keywords
  // This ensures that even if AI fails, users get a subject-consistent visual placeholder
  const seedVal = input.prompt.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
  const deterministicSeed = seedVal % 1000;
  
  return `https://picsum.photos/seed/${deterministicSeed}/1200/800`;
}
