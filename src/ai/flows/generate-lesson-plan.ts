'use server';
/**
 * @fileOverview A Genkit flow for generating detailed lesson plans aligned with the Zambian 3-6-6-3 curriculum.
 *
 * - generateLessonPlan - A function that generates a detailed 40-60 minute lesson plan.
 * - GenerateLessonPlanInput - The input type for the generateLessonPlan function.
 * - GenerateLessonPlanOutput - The return type for the generateLessonPlan function.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';

const GenerateLessonPlanInputSchema = z.object({
  topic: z.string().describe('The specific topic for the lesson.'),
  gradeLevel: z.string().describe('The level of the students (e.g., "Grade 6", "Form 2", "Form 4 - O Levels").'),
  subject: z.string().describe('The subject of the lesson (e.g., "Mathematics", "History", "Geography", "Physics").'),
  durationMinutes: z.number().int().min(40).max(60).describe('The desired duration of the lesson in minutes (between 40 and 60).'),
  curriculumStandards: z.array(z.string()).optional().describe('Optional: Specific curriculum standards or learning outcomes.'),
  templateType: z.enum(['direct instruction', 'inquiry', 'lab', 'discussion']).describe('The type of lesson plan template to use.'),
  learningObjectives: z.array(z.string()).optional().describe('Optional: Specific learning objectives to incorporate.'),
  previousKnowledge: z.string().optional().describe('Optional: What students should already know.'),
  materialsAvailable: z.array(z.string()).optional().describe('Optional: Any specific materials or resources available.'),
  // Sequence context
  partNumber: z.number().int().optional().describe('The current part in a multi-lesson sequence.'),
  totalParts: z.number().int().optional().describe('The total number of parts in a multi-lesson sequence.'),
});
export type GenerateLessonPlanInput = z.infer<typeof GenerateLessonPlanInputSchema>;

const GenerateLessonPlanOutputSchema = z.object({
  lessonTitle: z.string().describe('A concise and descriptive title for the lesson.'),
  learningObjectives: z.array(z.string()).describe('A list of clear and measurable learning objectives.'),
  durationMinutes: z.number().int().describe('The planned duration of the lesson in minutes.'),
  gradeLevel: z.string().describe('The target level for the lesson.'),
  subject: z.string().describe('The subject of the lesson.'),
  templateType: z.enum(['direct instruction', 'inquiry', 'lab', 'discussion']).describe('The template type used.'),
  sections: z.array(z.object({
    sectionTitle: z.string().describe('The title of the lesson section.'),
    activities: z.array(z.string()).describe('A list of detailed activities for this section.'),
    estimatedTimeMinutes: z.number().int().describe('The estimated duration for this section in minutes.'),
    visualAidPrompt: z.string().optional().describe('A descriptive prompt for an AI image generator to create a visual aid for this section.'),
  })).describe('An array of structured lesson sections.'),
  materialsNeeded: z.array(z.string()).describe('A list of all materials and resources required.'),
  differentiationStrategies: z.array(z.string()).describe('Strategies to support diverse learners.'),
  homeworkAssignment: z.string().describe('A description of the homework assignment.'),
});
export type GenerateLessonPlanOutput = z.infer<typeof GenerateLessonPlanOutputSchema>;

export async function generateLessonPlan(input: GenerateLessonPlanInput): Promise<GenerateLessonPlanOutput> {
  return generateLessonPlanFlow(input);
}

const generateLessonPlanPrompt = ai.definePrompt({
  name: 'generateLessonPlanPrompt',
  input: { schema: GenerateLessonPlanInputSchema },
  output: { schema: GenerateLessonPlanOutputSchema },
  prompt: `You are an expert instructional designer specializing in the Zambian 3-6-6-3 education system.

CRITICAL INSTRUCTIONS:
- CURRICULUM APPROACH: Use a Competence-Based Learning approach (not outcome-based).
- LANGUAGE: English is the language of instruction.
- GRADE STRUCTURE: Primary ends at Grade 6. Secondary is Forms 1-6.
- SUBJECTS: Ensure specialized sciences (Physics/Chemistry/Biology) are used for Form 4-6, and History/Geography/Civics are separate subjects.

{{#if totalParts}}
SEQUENCE CONTEXT:
This is Lesson {{{partNumber}}} of a {{{totalParts}}}-part sequence on the topic: {{{topic}}}.
- If Part 1: Focus on introduction, core concepts, and diagnostic assessment.
- If Middle Part: Focus on deep dive, application, and practice.
- If Final Part: Focus on synthesis, advanced applications, and summative evaluation of the topic.
{{/if}}

Generate a comprehensive lesson plan for a {{{durationMinutes}}}-minute session:
Subject: {{{subject}}}
Level: {{{gradeLevel}}}
Topic: {{{topic}}}{{#if totalParts}} (Part {{{partNumber}}}/{{{totalParts}}}){{/if}}
Template Type: {{{templateType}}}

{{#if learningObjectives}}Pre-defined Objectives:
{{#each learningObjectives}}- {{{this}}}
{{/each}}{{/if}}

{{#if previousKnowledge}}Previous Knowledge: {{{previousKnowledge}}}{{/if}}

Your lesson plan must include:
1. SMART learning objectives focused on competence.
2. Structured sections (Starter, Exposition, Practice, Assessment, Differentiation).
3. Specific differentiation strategies for the Zambian classroom context.
4. For important sections, provide a "visualAidPrompt" which describes an educational illustration that would help students understand the concept visually.

Please provide the output in JSON format.`,
});

const generateLessonPlanFlow = ai.defineFlow(
  {
    name: 'generateLessonPlanFlow',
    inputSchema: GenerateLessonPlanInputSchema,
    outputSchema: GenerateLessonPlanOutputSchema,
  },
  async (input) => {
    const { output } = await generateLessonPlanPrompt(input);
    return output!;
  }
);
