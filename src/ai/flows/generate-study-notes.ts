'use server';
/**
 * @fileOverview A Genkit flow for generating high-quality academic study notes with diagram-focused visual prompts.
 *
 * - generateStudyNotes - A function that handles the notes generation process.
 * - GenerateStudyNotesInput - The input type for the function.
 * - GenerateStudyNotesOutput - The return type for the function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const GenerateStudyNotesInputSchema = z.object({
  topic: z.string().describe('The specific topic for which to generate study notes.'),
  gradeLevel: z.string().describe('Target grade or form level (e.g. Grade 10, Form 3).'),
  subject: z.string().describe('The subject area (e.g. Biology, History).'),
  depth: z.enum(['Brief', 'Detailed', 'Comprehensive']).describe('The level of detail required.'),
  focus: z.enum(['General', 'Exam Prep', 'Simplified']).describe('The pedagogical focus of the notes.'),
});
export type GenerateStudyNotesInput = z.infer<typeof GenerateStudyNotesInputSchema>;

const NoteSectionSchema = z.object({
  title: z.string().describe('Heading for the section.'),
  content: z.string().describe('The body text of the section, often using bullet points or paragraphs.'),
  visualAidPrompt: z.string().optional().describe('A descriptive prompt for an AI image generator to create a professional DIAGRAM or LABELED DRAWING for this specific section.'),
});

const GenerateStudyNotesOutputSchema = z.object({
  title: z.string().describe('The formal title of the study notes.'),
  introduction: z.string().describe('A brief introduction to the topic.'),
  sections: z.array(NoteSectionSchema).describe('The main body of the notes, divided into logical sections.'),
  summary: z.string().describe('A concluding summary of key points.'),
  keyDefinitions: z.array(z.object({
    term: z.string().describe('The academic term.'),
    definition: z.string().describe('The meaning of the term in context.'),
  })).describe('A glossary of important terms.'),
});
export type GenerateStudyNotesOutput = z.infer<typeof GenerateStudyNotesOutputSchema>;

export async function generateStudyNotes(input: GenerateStudyNotesInput): Promise<GenerateStudyNotesOutput> {
  return generateStudyNotesFlow(input);
}

const prompt = ai.definePrompt({
  name: 'generateStudyNotesPrompt',
  input: {schema: GenerateStudyNotesInputSchema},
  output: {schema: GenerateStudyNotesOutputSchema},
  prompt: `You are an expert academic content creator for the Republic of Zambia's Ministry of Education.

SYSTEM CONTEXT:
- CURRICULUM: Zambian 3-6-6-3 structure.
- PEDAGOGY: Competence-Based Learning.
- LANGUAGE: Professional English.

Generate high-quality, structured study notes for:
Topic: {{{topic}}}
Level: {{{gradeLevel}}}
Subject: {{{subject}}}
Depth: {{{depth}}}
Focus: {{{focus}}}

Requirements:
1. ABSOLUTELY NO MARKDOWN SYMBOLS. Do not use hashes (#), asterisks (*), or hyphens (-) for lists in your response fields. 
2. Use clean, professional text formatting. For lists, use plain numbering (1., 2., 3.) or simple line breaks.
3. If depth is "Comprehensive", include sub-topics and detailed explanations.
4. If focus is "Exam Prep", emphasize key facts often tested in ECZ examinations.
5. If focus is "Simplified", use clear, accessible language for students with lower literacy levels.
6. Ensure logical flow from introduction to summary.
7. Provide a clear glossary of terms.
8. For each section, provide a "visualAidPrompt". This prompt MUST describe a clear, professional DIAGRAM, LABELED DRAWING, or technical illustration that clarifies the technical aspects of the text.`,
});

const generateStudyNotesFlow = ai.defineFlow(
  {
    name: 'generateStudyNotesFlow',
    inputSchema: GenerateStudyNotesInputSchema,
    outputSchema: GenerateStudyNotesOutputSchema,
  },
  async (input) => {
    const {output} = await prompt(input);
    return output!;
  }
);
