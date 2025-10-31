import Anthropic from '@anthropic-ai/sdk';
import type { Task } from '../types.js';

let client: Anthropic | null = null;

function getClient(): Anthropic {
  if (!client) {
    client = new Anthropic({
      apiKey: process.env.ANTHROPIC_API_KEY || '',
    });
  }
  return client;
}

const PLANNER_SYSTEM_PROMPT = `You are a task planner. Extract actionable tasks from user requests.

Return ONLY a valid JSON array of tasks. Each task should have:
- id: a unique identifier (use format "task-1", "task-2", etc.)
- description: a clear, concise description of what needs to be done

Example input: "make a todo list: 2+2, 3+3, 4+4"
Example output: [{"id":"task-1","description":"Calculate 2+2"},{"id":"task-2","description":"Calculate 3+3"},{"id":"task-3","description":"Calculate 4+4"}]

Return ONLY the JSON array, no other text.`;

export async function extractTasks(userInput: string): Promise<Task[]> {
  try {
    const response = await getClient().messages.create({
      model: 'claude-sonnet-4-20250514',
      max_tokens: 2048,
      system: PLANNER_SYSTEM_PROMPT,
      messages: [
        {
          role: 'user',
          content: userInput,
        },
      ],
    });

    const content = response.content[0];
    if (content.type !== 'text') {
      throw new Error('Unexpected response type from Claude');
    }

    // Parse the JSON response
    const text = content.text.trim();
    
    // Try to extract JSON from the response (in case there's extra text)
    const jsonMatch = text.match(/\[[\s\S]*\]/);
    const jsonText = jsonMatch ? jsonMatch[0] : text;
    
    const parsedTasks = JSON.parse(jsonText) as Array<{
      id: string;
      description: string;
    }>;

    // Convert to Task objects
    return parsedTasks.map((t) => ({
      id: t.id,
      description: t.description,
      status: 'pending' as const,
      createdAt: new Date(),
    }));
  } catch (error) {
    console.error('Error extracting tasks:', error);
    throw error;
  }
}

