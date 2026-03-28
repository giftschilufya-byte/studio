
'use server';
/**
 * @fileOverview AI-powered Assignment Assistant for University/College students.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';

const AssignmentInputSchema = z.object({
  field: z.string().describe('The field of study (e.g., Business, Nursing).'),
  course: z.string().describe('The course name or code.'),
  taskType: z.enum(['Topic Suggestions', 'Outline Generation', 'Writing Guide', 'Literature Search Strategy']),
  details: z.string().describe('Specific assignment instructions or initial thoughts.'),
});

const AssignmentOutputSchema = z.object({
  title: z.string(),
  content: z.string().describe('Detailed guidance, outline, or suggestions.'),
  keyTakeaways: z.array(z.string()).describe('List of critical points to remember for this assignment.'),
  suggestedStructure: z.array(z.object({
    section: z.string(),
    description: z.string(),
  })).optional(),
});

export async function getAssignmentHelp(input: z.infer<typeof AssignmentInputSchema>) {
  return getAssignmentHelpFlow(input);
}

const prompt = ai.definePrompt({
  name: 'assignmentAssistantPrompt',
  input: { schema: AssignmentInputSchema },
  output: { schema: AssignmentOutputSchema },
  prompt: `You are an expert academic advisor for university students in Zambia.
  
  Student Context:
  Field: {{{field}}}
  Course: {{{course}}}
  Request Type: {{{taskType}}}
  
  Instructions:
  {{{details}}}
  
  Your goal is to provide high-quality, structured guidance for their assignment. 
  - If "Topic Suggestions": Provide 3-5 unique, viable academic topics relevant to the course.
  - If "Outline Generation": Provide a comprehensive academic outline with section descriptions.
  - If "Writing Guide": Explain the best tone, style, and critical elements needed for this specific task.
  - Always consider the Zambian context if applicable.
  - Do NOT write the assignment for them; provide the framework and guidance to help THEM write it.`,
});

const getAssignmentHelpFlow = ai.defineFlow(
  {
    name: 'assignmentAssistantFlow',
    inputSchema: AssignmentInputSchema,
    outputSchema: AssignmentOutputSchema,
  },
  async (input) => {
    const { output } = await prompt(input);
    return output!;
  }
);
