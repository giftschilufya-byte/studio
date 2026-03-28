'use server';
/**
 * @fileOverview AI-powered Full Research Work Generator for Higher Education.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';

const ResearchInputSchema = z.object({
  researchTopic: z.string().describe('The main research question or topic.'),
  field: z.string().describe('Academic discipline.'),
  stage: z.enum(['Literature Review Draft', 'Methodology Draft', 'Full Research Proposal', 'Data Analysis Strategy']),
  context: z.string().optional().describe('Any specific constraints or goals.'),
});

const ResearchOutputSchema = z.object({
  title: z.string(),
  abstract: z.string().describe('A professional academic abstract.'),
  fullDraft: z.string().describe('The comprehensive, long-form draft of the requested research work.'),
  methodology: z.string().optional().describe('Specific details on research design, population, and instruments.'),
  references: z.array(z.string()).describe('A full list of formal academic references/bibliography.'),
  nextSteps: z.array(z.string()).describe('Actionable steps to take after this draft.'),
});

export async function getResearchHelp(input: z.infer<typeof ResearchInputSchema>) {
  return getResearchHelpFlow(input);
}

const prompt = ai.definePrompt({
  name: 'researchAssistantPrompt',
  input: { schema: ResearchInputSchema },
  output: { schema: ResearchOutputSchema },
  prompt: `You are a professional research consultant and academic author for Zambian higher education.
  
  RESEARCH CONTEXT:
  Topic: {{{researchTopic}}}
  Field: {{{field}}}
  Requested Stage: {{{stage}}}
  {{#if context}}Additional Context: {{{context}}}{{/if}}
  
  YOUR GOAL:
  Generate a COMPLETE, full-length research work draft for the specified stage.
  - Provide a formal academic title.
  - Write a clear, concise abstract.
  - Generate a comprehensive draft (Literature Review, Methodology, or Full Proposal) with deep analysis.
  - Integrate formal in-text citations throughout the draft.
  - Provide a full Bibliography/Reference list at the end.
  - Use formal, professional academic tone suitable for journals or thesis submission.
  - Ensure the content reflects current academic standards in Zambia.
  
  IMPORTANT: DO NOT use Markdown symbols like #, **, or - in your response fields. Use clean plain text formatting. For lists, use plain numbering (1., 2., 3.).`,
});

const getResearchHelpFlow = ai.defineFlow(
  {
    name: 'researchAssistantFlow',
    inputSchema: ResearchInputSchema,
    outputSchema: ResearchOutputSchema,
  },
  async (input) => {
    const { output } = await prompt(input);
    return output!;
  }
);
