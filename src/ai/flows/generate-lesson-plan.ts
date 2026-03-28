'use server';
/**
 * @fileOverview A Genkit flow for generating detailed lesson plans aligned with the formal Ministry of Education (Lukulu Day style) template.
 * Supports splitting topics into multiple sequential lesson plans.
 */

import { ai } from '@/ai/genkit';
import { z } from 'zod';

const LessonStepSchema = z.object({
  stageTime: z.string().describe("e.g., 'Introduction (5 mins)'"),
  teacherRole: z.string().describe("What the teacher does."),
  pupilRole: z.string().describe("What the pupils do."),
  assessmentCriteria: z.string().describe("How learning is assessed in this stage."),
});

const SingleLessonPlanSchema = z.object({
  subject: z.string(),
  topic: z.string(),
  subTopic: z.string().describe('Specific sub-focus for this specific part of the sequence.'),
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

const GenerateLessonPlanInputSchema = z.object({
  topic: z.string().describe('The specific topic for the lesson.'),
  gradeLevel: z.string().describe('The level of the students (e.g., "Form 3").'),
  subject: z.string().describe('The subject of the lesson.'),
  durationMinutes: z.number().int().min(40).max(80).describe('Duration in minutes.'),
  templateType: z.enum(['direct instruction', 'inquiry', 'lab', 'discussion']).describe('The teaching approach.'),
  previousKnowledge: z.string().optional().describe('What students already know.'),
  numPlans: z.number().int().min(1).max(5).default(1).describe('Number of sequential lesson plans to split this topic into.'),
});
export type GenerateLessonPlanInput = z.infer<typeof GenerateLessonPlanInputSchema>;

const GenerateLessonPlanOutputSchema = z.object({
  lessonPlans: z.array(SingleLessonPlanSchema).describe('A sequence of lesson plans for the topic.'),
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

Create a sequence of {{numPlans}} lesson plans following the Lukulu Day Secondary School format. 

Subject: {{{subject}}}
Overall Topic: {{{topic}}}
Grade: {{{gradeLevel}}}
Duration per Lesson: {{{durationMinutes}}} minutes

Requirements:
1. Generate exactly {{numPlans}} distinct lesson plans that show a logical progression through the topic.
2. For each plan, provide a detailed Sub-Topic specific to that part of the lesson sequence.
3. Define General and Specific Competences (as descriptive text blocks) aligned with the Zambian 3-6-6-3 syllabus.
4. Define a clear Lesson Goal and Rationale for each plan.
5. Detail the Learning Environment in 3 parts: Natural, Artificial, and Technological.
6. Create a table of activities with exactly 4 stages (Introduction, Development 1, Development 2, Conclusion) including: Stage/Time, Teacher's Role, Pupil's Role, and Assessment Criteria.
7. Use formal, professional educational language.
8. Provide sample enrolment and attendance numbers (e.g., 20 boys, 25 girls).

IMPORTANT: DO NOT use Markdown formatting symbols like #, **, or - in your response fields. Use clean, professional plain text formatting. For lists within content, use plain numbering (1., 2., 3.).`,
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
      if (!output || !output.lessonPlans) {
        throw new Error("The AI failed to generate valid lesson plans.");
      }
      return output;
    } catch (error: any) {
      console.error("AI Flow Error:", error);
      throw error;
    }
  }
);
