'use server';
/**
 * @fileOverview A Genkit flow for generating diverse assessment questions based on a topic, Bloom's Taxonomy level, and preferred format.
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
  numQuestions: z.number().int().min(1).max(20).default(10).describe('The exact number of questions to generate.'),
  preferredType: z.enum(['multiple-choice', 'short-answer', 'essay', 'mixed']).optional().describe('The preferred format of the questions.'),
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
  prompt: `You are an expert educator tasked with creating a bank of assessment questions.

Generate a list of assessment questions for the following specifications:
Topic: {{{topic}}}
Bloom's Taxonomy Level: {{{bloomLevel}}}
Number of Questions: {{numQuestions}}
Preferred Format: {{#if preferredType}}{{{preferredType}}}{{else}}mixed{{/if}}

Instructions:
- If format is "multiple-choice", provide ONLY multiple-choice questions with 4 plausible options.
- If format is "short-answer", provide questions requiring a few sentences.
- If format is "essay", provide complex, open-ended paragraph-style questions.
- If format is "mixed", provide a variety of all types.

Aim for exactly {{numQuestions}} questions. Ensure the questions strictly reflect the specified topic and Bloom's Taxonomy level.

Example of expected output for a multiple-choice question:
{
  "type": "multiple-choice",
  "question": "What is the capital of France?",
  "options": [
    {"text": "Berlin"},
    {"text": "Madrid"},
    {"text": "Paris"},
    {"text": "Rome"}
  ]
}
`,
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
