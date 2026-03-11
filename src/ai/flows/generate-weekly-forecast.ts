'use server';
/**
 * @fileOverview A Genkit flow for generating a weekly teaching forecast.
 *
 * - generateWeeklyForecast - A function that generates a preparation forecast for a specific week.
 * - GenerateWeeklyForecastInput - The input type for the function.
 * - GenerateWeeklyForecastOutput - The return type for the function.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';

const GenerateWeeklyForecastInputSchema = z.object({
  subject: z.string().describe('The subject being taught.'),
  gradeLevel: z.string().describe('The grade level of the students.'),
  weekNumber: z.number().int().min(1).max(15).describe('The specific week of the term.'),
  additionalContext: z.string().optional().describe('Any specific upcoming events or constraints.'),
});
export type GenerateWeeklyForecastInput = z.infer<typeof GenerateWeeklyForecastInputSchema>;

const ForecastTaskSchema = z.object({
  task: z.string().describe('The specific preparation task.'),
  priority: z.enum(['High', 'Medium', 'Low']).describe('The urgency of the task.'),
  category: z.enum(['Resource Prep', 'Grading', 'Planning', 'Admin']).describe('The category of work.'),
});

const ScheduleInsightSchema = z.object({
  day: z.enum(['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday']).describe('The day of the week.'),
  keyFocus: z.string().describe('The primary instructional focus or event for that day.'),
  potentialConflict: z.string().optional().describe('Any potential issues like lab shortages or holidays.'),
});

const GenerateWeeklyForecastOutputSchema = z.object({
  weekSummary: z.string().describe('A high-level overview of the weeks goals.'),
  preparationChecklist: z.array(ForecastTaskSchema).describe('A structured list of tasks to complete.'),
  dailyInsights: z.array(ScheduleInsightSchema).describe('Day-by-day highlights and warnings.'),
  generalAlerts: z.array(z.string()).describe('General system or pedagogical warnings for this specific week.'),
});
export type GenerateWeeklyForecastOutput = z.infer<typeof GenerateWeeklyForecastOutputSchema>;

export async function generateWeeklyForecast(input: GenerateWeeklyForecastInput): Promise<GenerateWeeklyForecastOutput> {
  return generateWeeklyForecastFlow(input);
}

const prompt = ai.definePrompt({
  name: 'generateWeeklyForecastPrompt',
  input: { schema: GenerateWeeklyForecastInputSchema },
  output: { schema: GenerateWeeklyForecastOutputSchema },
  prompt: `You are an expert educational administrator. Your task is to generate a proactive "Weekly Forecast" for a teacher.

Subject: {{{subject}}}
Grade Level: {{{gradeLevel}}}
Week of Term: {{{weekNumber}}}
{{#if additionalContext}}Additional Context: {{{additionalContext}}}{{/if}}

Provide a detailed forecast that includes:
1. A summary of the week's pedagogical focus.
2. A preparation checklist categorized by type (Planning, Resource Prep, etc.) with priority levels.
3. Daily insights for Monday through Friday, identifying what the teacher should be most aware of each day.
4. Any potential conflicts (e.g., if it's Week 8, it might be mid-term prep week; if it's Week 1, it's intro week).

Format the output as a structured JSON object matching the provided schema.`,
});

const generateWeeklyForecastFlow = ai.defineFlow(
  {
    name: 'generateWeeklyForecastFlow',
    inputSchema: GenerateWeeklyForecastInputSchema,
    outputSchema: GenerateWeeklyForecastOutputSchema,
  },
  async (input) => {
    const { output } = await prompt(input);
    return output!;
  }
);
