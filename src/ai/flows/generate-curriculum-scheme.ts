'use server';
/**
 * @fileOverview A Genkit flow for generating a comprehensive term-long scheme of work.
 *
 * - generateCurriculumScheme - A function that handles the scheme of work generation process.
 * - GenerateCurriculumSchemeInput - The input type for the generateCurriculumScheme function.
 * - GenerateCurriculumSchemeOutput - The return type for the generateCurriculumScheme function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const GenerateCurriculumSchemeInputSchema = z.object({
  subject: z.string().describe('The subject for which to generate the scheme of work (e.g., "Mathematics", "History").'),
  gradeLevel: z.string().describe('The grade level or age group for the curriculum (e.g., "Grade 7", "Year 10", "Kindergarten").'),
  termDuration: z.number().int().positive().describe('The duration of the term in weeks (e.g., 10, 12).'),
  curriculumStandards: z.string().describe('Specific curriculum standards or syllabus to follow (e.g., "Cambridge IGCSE Mathematics Syllabus 0580", "Zambian Primary School Curriculum").'),
});
export type GenerateCurriculumSchemeInput = z.infer<typeof GenerateCurriculumSchemeInputSchema>;

const WeeklyPlanSchema = z.object({
  week: z.number().int().positive().describe('The week number within the term.'),
  topic: z.string().describe('The main topic or theme for this week.'),
  learningObjectives: z.array(z.string()).describe('A list of specific learning objectives for the week.'),
  pacingNotes: z.string().describe('Notes on suggested pacing, time allocation, or differentiation strategies for the week.'),
  keyActivities: z.array(z.string()).describe('Examples of key activities, lessons, or content to cover for the week.'),
});

const GenerateCurriculumSchemeOutputSchema = z.object({
  schemeOfWork: z.array(WeeklyPlanSchema).describe('An array representing the comprehensive term-long scheme of work, broken down by week.'),
});
export type GenerateCurriculumSchemeOutput = z.infer<typeof GenerateCurriculumSchemeOutputSchema>;

export async function generateCurriculumScheme(input: GenerateCurriculumSchemeInput): Promise<GenerateCurriculumSchemeOutput> {
  return generateCurriculumSchemeFlow(input);
}

const prompt = ai.definePrompt({
  name: 'generateCurriculumSchemePrompt',
  input: {schema: GenerateCurriculumSchemeInputSchema},
  output: {schema: GenerateCurriculumSchemeOutputSchema},
  prompt: `You are an expert curriculum designer. Your task is to create a detailed, term-long scheme of work for a given subject and grade level, adhering to specified curriculum standards.

The scheme of work should be broken down week-by-week, outlining topics, specific learning objectives, pacing notes, and key activities for each week. Ensure the content is structured and paced appropriately for the specified term duration and grade level.

Inputs:
Subject: {{{subject}}}
Grade Level: {{{gradeLevel}}}
Term Duration (weeks): {{{termDuration}}}
Curriculum Standards: {{{curriculumStandards}}}

Generate a comprehensive scheme of work for the entire term, ensuring logical sequencing and appropriate depth for each week.`,
});

const generateCurriculumSchemeFlow = ai.defineFlow(
  {
    name: 'generateCurriculumSchemeFlow',
    inputSchema: GenerateCurriculumSchemeInputSchema,
    outputSchema: GenerateCurriculumSchemeOutputSchema,
  },
  async (input) => {
    const {output} = await prompt(input);
    return output!;
  }
);
