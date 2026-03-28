'use server';
/**
 * @fileOverview AI-powered Full Assignment Generator for University/College students.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';

const AssignmentInputSchema = z.object({
  field: z.string().describe('The field of study (e.g., Business, Nursing).'),
  course: z.string().describe('The course name or code.'),
  taskType: z.enum(['Topic Suggestions', 'Outline Generation', 'Writing Guide', 'Literature Search Strategy', 'Full Assignment Draft']),
  details: z.string().describe('Specific assignment instructions or initial thoughts.'),
});

const AssignmentOutputSchema = z.object({
  title: z.string(),
  introduction: z.string().describe('The formal introduction of the assignment.'),
  sections: z.array(z.object({
    heading: z.string(),
    content: z.string(),
  })).describe('The core body of the assignment, divided into logical headings.'),
  conclusion: z.string().describe('The concluding summary and final thoughts.'),
  references: z.array(z.string()).describe('A list of formal academic references used in the text.'),
  keyTakeaways: z.array(z.string()).describe('List of critical points to remember for this assignment.'),
});

export async function getAssignmentHelp(input: z.infer<typeof AssignmentInputSchema>) {
  return getAssignmentHelpFlow(input);
}

const prompt = ai.definePrompt({
  name: 'assignmentAssistantPrompt',
  input: { schema: AssignmentInputSchema },
  output: { schema: AssignmentOutputSchema },
  prompt: `You are an expert academic writer for university students in Zambia.
  
  STUDENT CONTEXT:
  Field: {{{field}}}
  Course: {{{course}}}
  Request Type: {{{taskType}}}
  
  INSTRUCTIONS:
  {{{details}}}
  
  YOUR GOAL:
  Generate a FULL, high-quality academic assignment draft. 
  - Provide a formal introduction that sets the context.
  - Create multiple body sections with clear, academic headings.
  - Write a comprehensive conclusion that synthesizes the main arguments.
  - Include accurate in-text citations throughout the text.
  - Provide a formal reference list at the end (APA or Harvard style).
  - Use high-level academic English and ensure relevance to the Zambian context where applicable.
  
  IMPORTANT: DO NOT use Markdown symbols like #, **, or - in your response fields. Use clean plain text formatting. For lists, use plain numbering (1., 2., 3.).`,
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
