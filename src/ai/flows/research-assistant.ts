
'use server';
/**
 * @fileOverview AI-powered Research Work Assistant for Higher Education.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';

const ResearchInputSchema = z.object({
  researchTopic: z.string().describe('The main research question or topic.'),
  field: z.string().describe('Academic discipline.'),
  stage: z.enum(['Literature Review Strategy', 'Methodology Design', 'Citation & Formatting Help', 'Data Analysis Planning']),
  context: z.string().optional().describe('Any specific constraints or goals.'),
});

const ResearchOutputSchema = z.object({
  strategy: z.string().describe('Comprehensive research strategy or guidance.'),
  recommendedMethodologies: z.array(z.string()).optional(),
  formattingTips: z.string().optional(),
  nextSteps: z.array(z.string()),
});

export async function getResearchHelp(input: z.infer<typeof ResearchInputSchema>) {
  return getResearchHelpFlow(input);
}

const prompt = ai.definePrompt({
  name: 'researchAssistantPrompt',
  input: { schema: ResearchInputSchema },
  output: { schema: ResearchOutputSchema },
  prompt: `You are a professional research consultant for Zambian higher education.
  
  Research Topic: {{{researchTopic}}}
  Field: {{{field}}}
  Requested Stage: {{{stage}}}
  {{#if context}}Additional Context: {{{context}}}{{/if}}
  
  Provide high-level academic consulting:
  - For Literature Review: Suggest keywords, search strategies, and how to synthesize existing work.
  - For Methodology: Suggest appropriate qualitative or quantitative methods aligned with the topic.
  - For Citation: Provide guidance on APA, MLA, or Harvard styles specifically for the provided topic.
  - Always maintain a formal academic tone.`,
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
