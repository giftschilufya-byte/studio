'use server';
/**
 * @fileOverview A Genkit flow for generating diverse assessment questions based on a topic and Bloom's Taxonomy level.
 *
 * - generateAssessmentItems - A function that generates assessment questions.
 * - GenerateAssessmentItemsInput - The input type for the generateAssessmentItems function.
 * - GenerateAssessmentItemsOutput - The return type for the generateAssessmentItems function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const GenerateAssessmentItemsInputSchema = z.object({
  topic: z.string().describe('The specific topic for which to generate assessment questions.'),
  bloomLevel: z.enum(['Remember', 'Understand', 'Apply', 'Analyze', 'Evaluate', 'Create']).describe("The desired Bloom's Taxonomy level for the assessment questions."),
});
export type GenerateAssessmentItemsInput = z.infer<typeof GenerateAssessmentItemsInputSchema>;

const MultipleChoiceOptionSchema = z.object({
  text: z.string().describe('The text of a multiple-choice option.'),
});

const AssessmentItemSchema = z.object({
  type: z.enum(['multiple-choice', 'short-answer', 'essay']).describe('The type of assessment question.'),
  question: z.string().describe('The text of the assessment question.'),
  options: z.array(MultipleChoiceOptionSchema).optional().describe('Options for multiple-choice questions.'),
});

const GenerateAssessmentItemsOutputSchema = z.object({
  assessmentItems: z.array(AssessmentItemSchema).describe('A bank of diverse assessment questions.'),
});
export type GenerateAssessmentItemsOutput = z.infer<typeof GenerateAssessmentItemsOutputSchema>;

export async function generateAssessmentItems(input: GenerateAssessmentItemsInput): Promise<GenerateAssessmentItemsOutput> {
  return generateAssessmentItemsFlow(input);
}

const prompt = ai.definePrompt({
  name: 'generateAssessmentItemsPrompt',
  input: {schema: GenerateAssessmentItemsInputSchema},
  output: {schema: GenerateAssessmentItemsOutputSchema},
  prompt: `You are an expert educator tasked with creating a bank of diverse assessment questions.\n\nGenerate a list of assessment questions for the following specifications:\nTopic: {{{topic}}}\nBloom's Taxonomy Level: {{{bloomLevel}}}\n\nInclude a mix of multiple-choice, short-answer, and essay questions.\nFor multiple-choice questions, provide at least 4 options. Ensure the options are plausible.\nThe questions should accurately reflect the specified topic and Bloom's Taxonomy level.\nAim for at least 5-7 questions, ensuring diversity in type.\n\nExample of expected output for a multiple-choice question:\n{\n  "type": "multiple-choice",\n  "question": "What is the capital of France?",\n  "options": [\n    {"text": "Berlin"},\n    {"text": "Madrid"},\n    {"text": "Paris"},\n    {"text": "Rome"}\n  ]\n}\n\nExample of expected output for a short-answer question:\n{\n  "type": "short-answer",\n  "question": "Explain the primary function of photosynthesis."\n}\n\nExample of expected output for an essay question:\n{\n  "type": "essay",\n  "question": "Discuss the socio-economic impacts of the Industrial Revolution on 19th-century Europe."\n}\n`,
});

const generateAssessmentItemsFlow = ai.defineFlow(
  {
    name: 'generateAssessmentItemsFlow',
    inputSchema: GenerateAssessmentItemsInputSchema,
    outputSchema: GenerateAssessmentItemsOutputSchema,
  },
  async (input) => {
    const {output} = await prompt(input);
    return output!;
  }
);
