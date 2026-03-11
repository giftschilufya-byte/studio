'use server';
/**
 * @fileOverview A Genkit flow for generating detailed lesson plans.
 *
 * - generateLessonPlan - A function that generates a detailed 40-60 minute lesson plan.
 * - GenerateLessonPlanInput - The input type for the generateLessonPlan function.
 * - GenerateLessonPlanOutput - The return type for the generateLessonPlan function.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';

const GenerateLessonPlanInputSchema = z.object({
  topic: z.string().describe('The specific topic for the lesson.'),
  gradeLevel: z.string().describe('The grade level of the students (e.g., "Grade 5", "High School - Year 10").'),
  subject: z.string().describe('The subject of the lesson (e.g., "Mathematics", "History", "Science").'),
  durationMinutes: z.number().int().min(40).max(60).describe('The desired duration of the lesson in minutes (between 40 and 60).'),
  curriculumStandards: z.array(z.string()).optional().describe('Optional: Specific curriculum standards or learning outcomes that need to be met.'),
  templateType: z.enum(['direct instruction', 'inquiry', 'lab', 'discussion']).describe('The type of lesson plan template to use.'),
  learningObjectives: z.array(z.string()).optional().describe('Optional: Specific learning objectives to incorporate into the lesson.'),
  previousKnowledge: z.string().optional().describe('Optional: What students should already know before this lesson.'),
  materialsAvailable: z.array(z.string()).optional().describe('Optional: Any specific materials or resources available for the lesson.'),
});
export type GenerateLessonPlanInput = z.infer<typeof GenerateLessonPlanInputSchema>;

const GenerateLessonPlanOutputSchema = z.object({
  lessonTitle: z.string().describe('A concise and descriptive title for the lesson.'),
  learningObjectives: z.array(z.string()).describe('A list of clear and measurable learning objectives for the lesson.'),
  durationMinutes: z.number().int().describe('The planned duration of the lesson in minutes.'),
  gradeLevel: z.string().describe('The target grade level for the lesson.'),
  subject: z.string().describe('The subject of the lesson.'),
  templateType: z.enum(['direct instruction', 'inquiry', 'lab', 'discussion']).describe('The template type used for the lesson plan.'),
  sections: z.array(z.object({
    sectionTitle: z.string().describe('The title of the lesson section (e.g., "Starter", "Exposition", "Practice", "Assessment", "Differentiation", "Homework").'),
    activities: z.array(z.string()).describe('A list of detailed activities for this section.'),
    estimatedTimeMinutes: z.number().int().describe('The estimated duration for this section in minutes.'),
  })).describe('An array of structured lesson sections.'),
  materialsNeeded: z.array(z.string()).describe('A list of all materials and resources required for the lesson.'),
  differentiationStrategies: z.array(z.string()).describe('Strategies to differentiate instruction for diverse learners.'),
  homeworkAssignment: z.string().describe('A description of the homework assignment, if any.'),
});
export type GenerateLessonPlanOutput = z.infer<typeof GenerateLessonPlanOutputSchema>;

export async function generateLessonPlan(input: GenerateLessonPlanInput): Promise<GenerateLessonPlanOutput> {
  return generateLessonPlanFlow(input);
}

const generateLessonPlanPrompt = ai.definePrompt({
  name: 'generateLessonPlanPrompt',
  input: { schema: GenerateLessonPlanInputSchema },
  output: { schema: GenerateLessonPlanOutputSchema },
  prompt: `You are an expert instructional designer and teacher. Your task is to create a detailed, engaging, and effective lesson plan.

Generate a comprehensive lesson plan for a {{{durationMinutes}}}-minute session based on the following information:

Subject: {{{subject}}}
Grade Level: {{{gradeLevel}}}
Topic: {{{topic}}}
Template Type: {{{templateType}}}

{{#if learningObjectives}}Pre-defined Learning Objectives:
{{#each learningObjectives}}- {{{this}}}
{{/each}}{{/if}}

{{#if previousKnowledge}}Students' Previous Knowledge: {{{previousKnowledge}}}{{/if}}

{{#if curriculumStandards}}Curriculum Standards to Address:
{{#each curriculumStandards}}- {{{this}}}
{{/each}}{{/if}}

{{#if materialsAvailable}}Available Materials: {{#each materialsAvailable}}{{{this}}}{{#unless @last}}, {{/unless}}{{/each}}{{/if}}

Your lesson plan must include:
1.  A clear lesson title.
2.  Specific, measurable, achievable, relevant, and time-bound (SMART) learning objectives.
3.  Structured sections with estimated timings, including:
    -   Starter (an engaging opening activity).
    -   Exposition (main content delivery).
    -   Practice (activities for students to apply new knowledge/skills).
    -   Assessment (formative or summative checks for understanding).
    -   Differentiation (strategies to support varied learning needs).
    -   Homework (optional, but include if appropriate).
4.  A list of all necessary materials.
5.  Specific differentiation strategies.

Ensure the total estimated time for sections aligns with the specified duration of {{{durationMinutes}}} minutes.

Please provide the output in a JSON format matching the following schema:
${JSON.stringify(GenerateLessonPlanOutputSchema.shape, null, 2)}`,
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
