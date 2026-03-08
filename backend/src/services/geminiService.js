const { GoogleGenAI } = require('@google/genai');

let ai = null;

function getGenAI() {
  if (!ai) {
    if (!process.env.GEMINI_API_KEY) {
      throw new Error('GEMINI_API_KEY is not defined in environment variables');
    }
    // The SDK automatically picks up GEMINI_API_KEY from environment,
    // but we can pass it explicitly via { apiKey: ... } if needed down the line.
    ai = new GoogleGenAI({});
  }
  return ai;
}

/**
 * Sends a prompt to Gemini API to extract an array of tasks.
 * @param {string} textChunk 
 * @param {Object} context { domain, task_type, instructions, additional_context }
 * @returns {Promise<Array>} tasks
 */
async function generateTasksFromChunk(textChunk, context) {
  const genAI = getGenAI();
  const limit = context.limit || 15;

const prompt = `
You are a strict task extraction engine.

Your objective is to analyze the provided document and convert its content into highly clear, strictly actionable tasks that a team member could directly perform.
CRITICAL RULES:
- EVERY task must be a concrete, measurable action. If it's not an action, DO NOT list it as a task.
- ABSOLUTELY NO DUPLICATES. You must cross-check all extracted tasks and remove any redundant, overlapping, or identical tasks before returning the list.

Use ALL available context when determining tasks.

-----------------------
CONTEXT
-----------------------
Domain: ${context.domain || 'Not specified'}
Task Type: ${context.task_type || 'Not specified'}
Instructions: ${context.instructions || 'Not specified'}
Additional Context: ${context.additional_context || 'Not specified'}

-----------------------
DOCUMENT CONTENT
-----------------------
${textChunk}

-----------------------
TASK EXTRACTION RULES
-----------------------

1. ONLY extract clear, highly actionable tasks explicitly stated or strongly implied by the document.
2. Do NOT summarize the document or extract informational notes.
3. ABSOLUTELY NO DUPLICATE OR OVERLAPPING TASKS. Review your final list and combine or eliminate any repetitive tasks.
4. Each task must represent a concrete action someone can execute. Start titles with strong action verbs (e.g., "Review", "Verify", "Submit", "Implement", "Update", "Analyze").
5. Do NOT generate hypothetical or speculative tasks.
6. If the document contains procedural instructions, convert each major step into a distinct, meaningful task. Combine overly granular steps.
7. Use the provided CONTEXT to refine the tasks.
8. Generate a MAXIMUM of ${limit} 100% unique tasks, but QUALITY and RELEVANCE are far more important than quantity. Do NOT force yourself to generate ${limit} tasks if there aren't that many concrete, actionable steps.
9. If only 1, 3, or 5 highly relevant tasks exist, return ONLY those. It is completely acceptable and preferred to return fewer tasks of high quality.
10. Priorities must be one of:
   - "High" (mandatory / compliance / critical actions)
   - "Medium" (important but not urgent)
   - "Low" (supporting or optional tasks)

-----------------------
TASK QUALITY GUIDELINES
-----------------------

A good task must:
- Be specific and highly actionable
- Contain a clear action verb
- Reference the relevant requirement from the document
- Be understandable without re-reading the entire document

Bad task examples:
- "Understand the policy" (Not actionable/measurable)
- "Update document" (Too vague)
- "Ensure compliance" (Not a concrete step)

Good task example:
- "Review the KYC policy update and verify whether current onboarding procedures comply with the revised requirements."

-----------------------
OUTPUT FORMAT
-----------------------

Return STRICT JSON.
Return ONLY a JSON array.
Do NOT include markdown.
Do NOT include explanations.

Each task must follow this structure:

[
  {
    "title": "Short actionable task title starting with a verb",
    "description": "Detailed explanation of the specific action required and context from the document.",
    "priority": "High | Medium | Low"
  }
]

Return a maximum of ${limit} completely unique tasks.
`;

  try {
    const response = await genAI.models.generateContent({
      model: "gemini-2.5-flash", // updated based on the new SDK standard model options
      contents: prompt,
    });
    
    const text = response.text;
    
    // Attempt to parse JSON response. Remove markdown ticks if present.
    let jsonStr = text.trim();
    if (jsonStr.startsWith('\`\`\`json')) {
      jsonStr = jsonStr.replace(/^\`\`\`json/g, '').replace(/\`\`\`$/g, '').trim();
    } else if (jsonStr.startsWith('\`\`\`')) {
      jsonStr = jsonStr.replace(/^\`\`\`/g, '').replace(/\`\`\`$/g, '').trim();
    }

    const tasks = JSON.parse(jsonStr);
    return Array.isArray(tasks) ? tasks.slice(0, limit) : [];
  } catch (err) {
    console.error('AI Processing error:', err);
    throw new Error('AI_PROCESSING_ERROR');
  }
}

module.exports = {
  generateTasksFromChunk
};
