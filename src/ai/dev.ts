import { config } from 'dotenv';
config();

import '@/ai/flows/generate-survival-report.ts';
import '@/ai/flows/generate-quote.ts';
import '@/ai/schemas.ts';
import '@/ai/tools/distress-signal-tool.ts';
import '@/ai/flows/extract-facts-from-data.ts';
import '@/ai/flows/generate-final-report.ts';
