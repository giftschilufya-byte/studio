'use server';
/**
 * @fileOverview A Genkit flow for generating a comprehensive term-long scheme of work for the Zambian 3-6-6-3 system.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const GenerateCurriculumSchemeInputSchema = z.object({
  subject: z.string().describe('The subject (e.g., "History", "Civics", "Biology").'),
  gradeLevel: z.string().describe('The level (e.g., "Grade 5", "Form 1", "Form 4").'),
  termDuration: z.number().int().positive().describe('Duration in weeks.'),
  curriculumStandards: z.string().describe('Specific standards or syllabus name.'),
  referenceContent: z.string().optional().describe('Extracted text from an uploaded document or existing scheme.'),
});
export type GenerateCurriculumSchemeInput = z.infer<typeof GenerateCurriculumSchemeInputSchema>;

const WeeklyPlanSchema = z.object({
  week: z.number().int().positive().describe('Week number.'),
  topic: z.string().describe('Main theme for this week.'),
  subTopic: z.string().describe('Specific sub-focus for the week.'),
  learningObjectives: z.array(z.string()).describe('Competence-based learning objectives.'),
  pacingNotes: z.string().describe('Notes on suggested pacing or differentiation.'),
  keyActivities: z.array(z.string()).describe('Key activities or content to cover.'),
});

const GenerateCurriculumSchemeOutputSchema = z.object({
  schemeOfWork: z.array(WeeklyPlanSchema).describe('The term-long scheme of work.'),
});
export type GenerateCurriculumSchemeOutput = z.infer<typeof GenerateCurriculumSchemeOutputSchema>;

export async function generateCurriculumScheme(input: GenerateCurriculumSchemeInput): Promise<GenerateCurriculumSchemeOutput> {
  return generateCurriculumSchemeFlow(input);
}

const prompt = ai.definePrompt({
  name: 'generateCurriculumSchemePrompt',
  input: {schema: GenerateCurriculumSchemeInputSchema},
  output: {schema: GenerateCurriculumSchemeOutputSchema},
  prompt: `You are an expert curriculum designer for the Republic of Zambia's Ministry of Education.

SYSTEM CONTEXT:
- STRUCTURE: 3-6-6-3 system.
- LEVELS: Grade 1-6 (Primary), Form 1-6 (Secondary).
- PEDAGOGY: Shift to Competence-Based Learning.
- LANGUAGE: English for all levels.

{{#if referenceContent}}
REFERENCE MATERIAL (Use this as the primary guide for structure and topics):
{{{referenceContent}}}
{{/if}}

Adhere to: {{{curriculumStandards}}}

Inputs:
Subject: {{{subject}}}
Level: {{{gradeLevel}}}
Term Duration (weeks): {{{termDuration}}}

Generate a comprehensive week-by-week scheme of work that prioritizes competence-based objectives and logical sequencing according to the 3-6-6-3 structure. 
For each week, define a clear Topic and a detailed Sub-Topic.
If reference material is provided, ensure the generated scheme aligns with the topics and sequence mentioned there while adapting them to the MOE digital standards.

IMPORTANT: DO NOT use Markdown symbols like #, **, or - in your response fields. Use clean plain text formatting.`,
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
