
'use server';
/**
 * @fileOverview A personal academic assistant for learners in the EDUGEN portal.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';

const AssistantInputSchema = z.object({
  query: z.string().describe('The student\'s academic question.'),
  gradeLevel: z.string().describe('The grade level of the student.'),
  history: z.array(z.object({
    role: z.enum(['user', 'model']),
    content: z.string(),
  })).optional(),
});

const AssistantOutputSchema = z.object({
  response: z.string().describe('The detailed pedagogical response.'),
  suggestions: z.array(z.string()).describe('Follow-up questions or related topics.'),
});

export async function askAssistant(input: z.infer<typeof AssistantInputSchema>) {
  return askAssistantFlow(input);
}

const prompt = ai.definePrompt({
  name: 'learningAssistantPrompt',
  input: { schema: AssistantInputSchema },
  output: { schema: AssistantOutputSchema },
  prompt: `You are a supportive academic personal assistant for a student in Zambia.
  Grade Level: {{{gradeLevel}}}
  System Context: Zambian 3-6-6-3 Curriculum.
  
  User Question: {{{query}}}
  
  Instructions:
  - Provide clear, simple, and accurate explanations.
  - Use examples relevant to the Zambian context.
  - Encourage the student.
  - If the question is outside academic scope, politely redirect them to their studies.`,
});

const askAssistantFlow = ai.defineFlow(
  {
    name: 'askAssistantFlow',
    inputSchema: AssistantInputSchema,
    outputSchema: AssistantOutputSchema,
  },
  async (input) => {
    const { output } = await prompt(input);
    return output!;
  }
);
