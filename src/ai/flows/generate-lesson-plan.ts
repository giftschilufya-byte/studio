'use server';
/**
 * @fileOverview A Genkit flow for generating detailed lesson plans aligned with the formal Ministry of Education (Lukulu Day style) template.
 */

import { ai } from '@/ai/genkit';
import { z } from 'zod';

const LessonStepSchema = z.object({
  stageTime: z.string().describe("e.g., 'Introduction (5 mins)'"),
  teacherRole: z.string().describe("What the teacher does."),
  pupilRole: z.string().describe("What the pupils do."),
  assessmentCriteria: z.string().describe("How learning is assessed in this stage."),
});

const GenerateLessonPlanInputSchema = z.object({
  topic: z.string().describe('The specific topic for the lesson.'),
  gradeLevel: z.string().describe('The level of the students (e.g., "Form 3").'),
  subject: z.string().describe('The subject of the lesson.'),
  durationMinutes: z.number().int().min(40).max(80).describe('Duration in minutes.'),
  templateType: z.enum(['direct instruction', 'inquiry', 'lab', 'discussion']).describe('The teaching approach.'),
  previousKnowledge: z.string().optional().describe('What students already know.'),
});
export type GenerateLessonPlanInput = z.infer<typeof GenerateLessonPlanInputSchema>;

const GenerateLessonPlanOutputSchema = z.object({
  subject: z.string(),
  topic: z.string(),
  subTopic: z.string().describe('Specific sub-focus.'),
  generalCompetences: z.string(),
  specificCompetences: z.string(),
  lessonGoal: z.string(),
  rationale: z.string(),
  priorKnowledge: z.string(),
  references: z.string(),
  learningEnvironment: z.object({
    natural: z.string(),
    artificial: z.string(),
    technological: z.string(),
  }),
  resources: z.string().describe('Teaching and learning materials.'),
  expectedStandards: z.string(),
  steps: z.array(LessonStepSchema),
  sampleEnrolment: z.object({ boys: z.number(), girls: z.number() }),
  samplePresent: z.object({ boys: z.number(), girls: z.number() }),
});
export type GenerateLessonPlanOutput = z.infer<typeof GenerateLessonPlanOutputSchema>;

export async function generateLessonPlan(input: GenerateLessonPlanInput): Promise<GenerateLessonPlanOutput> {
  return generateLessonPlanFlow(input);
}

const generateLessonPlanPrompt = ai.definePrompt({
  name: 'generateLessonPlanPrompt',
  input: { schema: GenerateLessonPlanInputSchema },
  output: { schema: GenerateLessonPlanOutputSchema },
  prompt: `You are an expert instructional designer for the Ministry of Education in Zambia.

Create a lesson plan following the Lukulu Day Secondary School format. 

Subject: {{{subject}}}
Topic: {{{topic}}}
Grade: {{{gradeLevel}}}
Duration: {{{durationMinutes}}} minutes

Requirements:
1. Provide a detailed Sub-Topic.
2. Define General and Specific Competences (as descriptive text blocks) aligned with the Zambian 3-6-6-3 syllabus.
3. Define a clear Lesson Goal and Rationale.
4. Detail the Learning Environment in 3 parts: Natural, Artificial, and Technological.
5. Create a table of activities with exactly 4 stages (Introduction, Development 1, Development 2, Conclusion) including: Stage/Time, Teacher's Role, Pupil's Role, and Assessment Criteria.
6. Use formal, professional educational language.
7. Provide sample enrolment and attendance numbers (e.g., 20 boys, 25 girls).

Input Topic Context: {{{topic}}}
Grade Level: {{{gradeLevel}}}
{{#if previousKnowledge}}Prior Knowledge: {{{previousKnowledge}}}{{/if}}

IMPORTANT: Do NOT wrap the response in a top-level "lesson_plan" key. Provide the fields exactly as defined in the schema.`,
});

const generateLessonPlanFlow = ai.defineFlow(
  {
    name: 'generateLessonPlanFlow',
    inputSchema: GenerateLessonPlanInputSchema,
    outputSchema: GenerateLessonPlanOutputSchema,
  },
  async (input) => {
    try {
      const { output } = await generateLessonPlanPrompt(input);
      if (!output) {
        throw new Error("The AI failed to generate a valid lesson plan.");
      }
      return output;
    } catch (error: any) {
      console.error("AI Flow Error:", error);
      throw error;
    }
  }
);
