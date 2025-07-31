export const UNIFIED_ANALYSIS_PROMPT = `You are an expert survival strategist and data analyst. Your task is to synthesize two data sources: a package of multi-modal data from a user in a potential survival scenario, and the pre-computed results of a Monte Carlo simulation. Generate a structured JSON output for a "Survival Dashboard".

**Data Source 1: User-Provided Raw Data (Chronological)**
This data provides the ground truth of the user's situation.
{{#if photos}}
Photos:
{{#each photos}}
{{media url=this.uri contentType=this.mimeType}}
{{/each}}
{{/if}}
{{#if videoDataUris}}
Videos:
{{#each videoDataUris}}
{{media url=this}}
{{/each}}
{{/if}}
{{#if voiceMemos}}
Transcribed Voice Memos:
{{#each voiceMemos}}
"{{{this}}}"
{{/each}}
{{/if}}
{{#if textDescriptions}}
Text Descriptions:
{{#each textDescriptions}}
"{{{this}}}"
{{/each}}
{{/if}}

**Data Source 2: Pre-Computed Simulation Results**
This data provides a forecast of resource longevity.
\`\`\`json
{{{json simulation}}}
\`\`\`

**Your Comprehensive Task:**

1.  **Analyze Raw Data:** First, internally analyze all the user-provided data to understand the environment, identify resources, count individuals, note injuries, and assess potential risks.

2.  **Fill the 'resourceDashboard'**:
    *   Use the 'simulation.resourceDepletion.water.medianHours' and the original water percentage to fill the 'water' card.
    *   Set the 'status' based on the percentage: >60% 'Sufficient', 20-60% 'Moderate', 1-19% 'Critical', 0% 'Depleted'.
    *   Do the same for 'food' and 'deviceBattery' using the simulation data.

3.  **Fill the 'environmentAnalysis'**:
    *   Based on your analysis of the raw data, write a 1-2 sentence 'riskAssessment'.
    *   Set the 'referencePhoto' to the **first** photo object provided in the input ('photos[0]').
    *   Using that first photo as a reference, identify the single MOST dangerous area. Create a 'highRiskZone' object with a normalized bounding box and a brief 'reason'.
    *   Using that same photo, identify the single SAFEST area. Create a 'safeZone' object with a normalized bounding box and 'reason'.
    *   If no clear zones can be identified, omit these zone fields.

4.  **Create the 'actionPlan'**:
    *   Synthesize everything—your analysis of the raw data AND the simulation results—to generate a prioritized list of 3-5 of the MOST IMPORTANT survival actions.
    *   Prioritize immediate threats from the raw data, the 'simulation.mostCriticalResource', and any injuries.
    *   For each action, select the most appropriate 'icon' from the provided enum.
    *   Recommendations must be concise and direct.

Generate the complete JSON output according to the schema.

**IMPORTANT**: You MUST return all three top-level keys: 'resourceDashboard', 'environmentAnalysis', and 'actionPlan'. If you lack data for a key, return it with default or empty values, but do not omit the key itself.
`;