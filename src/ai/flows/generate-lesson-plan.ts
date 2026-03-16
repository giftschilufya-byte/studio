'use server';
/**
 * @fileOverview A Genkit flow for generating detailed lesson plans aligned with the formal Ministry of Education template.
 *
 * - generateLessonPlan - A function that generates a formal lesson plan.
 * - GenerateLessonPlanInput - The input type for the generateLessonPlan function.
 * - GenerateLessonPlanOutput - The return type for the generateLessonPlan function.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';

const GenerateLessonPlanInputSchema = z.object({
  topic: z.string().describe('The specific topic for the lesson.'),
  gradeLevel: z.string().describe('The level of the students (e.g., "Grade 5B").'),
  subject: z.string().describe('The subject of the lesson (e.g., "Mathematics").'),
  durationMinutes: z.number().int().min(40).max(60).describe('The desired duration of the lesson in minutes.'),
  templateType: z.enum(['direct instruction', 'inquiry', 'lab', 'discussion']).describe('The type of lesson plan template to use.'),
  previousKnowledge: z.string().optional().describe('Optional: What students should already know.'),
  // Sequence context
  partNumber: z.number().int().optional().describe('The current part in a multi-lesson sequence.'),
  totalParts: z.number().int().optional().describe('The total number of parts in a multi-lesson sequence.'),
});
export type GenerateLessonPlanInput = z.infer<typeof GenerateLessonPlanInputSchema>;

const LessonStepSchema = z.object({
  stepName: z.string().describe('Introduction, Step 1, etc.'),
  teacherActivities: z.array(z.string()).describe("Detailed actions by the teacher."),
  learnerActivities: z.array(z.string()).describe("Expected actions/responses from learners."),
  method: z.string().describe("Teaching method used (e.g., Demonstration, Discussion)."),
  timeAllocated: z.string().describe("Duration for this specific step (e.g., '5 mins')."),
});

const GenerateLessonPlanOutputSchema = z.object({
  lessonTitle: z.string().describe('A formal title for the lesson.'),
  rationale: z.string().describe('The educational reason for teaching this topic.'),
  specificCompetence: z.string().describe('What the learner will be able to do.'),
  expectedStandard: z.string().describe('The target level of achievement.'),
  prerequisiteKnowledge: z.string().describe('Previous knowledge required.'),
  references: z.array(z.string()).describe('Books or documents used.'),
  steps: z.array(LessonStepSchema).describe('The structured table of activities.'),
  sampleEnrolment: z.object({
    boys: z.number(),
    girls: z.number(),
    total: z.number(),
  }),
  samplePresent: z.object({
    boys: z.number(),
    girls: z.number(),
    total: z.number(),
  }),
  sampleAbsent: z.number(),
});
export type GenerateLessonPlanOutput = z.infer<typeof GenerateLessonPlanOutputSchema>;

export async function generateLessonPlan(input: GenerateLessonPlanInput): Promise<GenerateLessonPlanOutput> {
  return generateLessonPlanFlow(input);
}

const generateLessonPlanPrompt = ai.definePrompt({
  name: 'generateLessonPlanPrompt',
  input: { schema: GenerateLessonPlanInputSchema },
  output: { schema: GenerateLessonPlanOutputSchema },
  prompt: `You are an expert instructional designer for the Ministry of Education.

Create a detailed and formal lesson plan for {{{subject}}} for Grade {{{gradeLevel}}} on the topic '{{{topic}}}'.

CRITICAL INSTRUCTIONS:
- Use formal educational language.
- Follow the Ministry of Education template structure exactly.
- Provide a clear Rationale, Specific Competence, Expected Standard, and Prerequisite Knowledge.
- The 'steps' should include Introduction and logical progression steps (Step 1, Step 2, Conclusion).
- Provide sample enrolment and attendance numbers that are realistic for a Zambian classroom context (Total around 40-60).

Input:
Topic: {{{topic}}}
Grade: {{{gradeLevel}}}
Subject: {{{subject}}}
Duration: {{{durationMinutes}}} minutes
{{#if previousKnowledge}}Previous Knowledge Context: {{{previousKnowledge}}}{{/if}}

Please provide the output in the requested JSON format.`,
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
