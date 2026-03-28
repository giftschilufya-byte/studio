
import { config } from 'dotenv';
config();

import '@/ai/flows/generate-lesson-plan.ts';
import '@/ai/flows/generate-curriculum-scheme.ts';
import '@/ai/flows/generate-assessment-items.ts';
import '@/ai/flows/generate-weekly-forecast.ts';
import '@/ai/flows/generate-study-notes.ts';
import '@/ai/flows/generate-image.ts';
import '@/ai/flows/learning-assistant.ts';
import '@/ai/flows/assignment-assistant.ts';
import '@/ai/flows/research-assistant.ts';
