import fs from 'fs/promises';
import path from 'path';
import { existsSync } from 'fs';
import type { AgentContext } from '../types.js';

const AGENT_CONTEXT_FILE = '.agent-context.json';

function getAgentContextPath(): string {
  return path.join(process.cwd(), AGENT_CONTEXT_FILE);
}

export async function saveAgentContexts(
  agents: Record<string, AgentContext>
): Promise<void> {
  try {
    const data = {
      agents,
      timestamp: new Date().toISOString(),
      version: '1.0',
    };

    await fs.writeFile(
      getAgentContextPath(),
      JSON.stringify(data, null, 2),
      'utf-8'
    );
  } catch (error) {
    console.error('Failed to save agent contexts:', error);
  }
}

export async function loadAgentContexts(): Promise<Record<string, AgentContext> | null> {
  try {
    const contextPath = getAgentContextPath();

    if (!existsSync(contextPath)) {
      return null;
    }

    const content = await fs.readFile(contextPath, 'utf-8');
    const data = JSON.parse(content) as {
      agents: Record<string, AgentContext>;
      timestamp: string;
      version: string;
    };

    // Convert date strings back to Date objects
    for (const [id, agent] of Object.entries(data.agents)) {
      agent.createdAt = new Date(agent.createdAt);
      agent.lastActivityAt = new Date(agent.lastActivityAt);
      agent.messages = agent.messages.map((msg) => ({
        ...msg,
        timestamp: new Date(msg.timestamp),
      }));
    }

    return data.agents;
  } catch (error) {
    console.error('Failed to load agent contexts:', error);
    return null;
  }
}

export async function clearAgentContexts(): Promise<void> {
  try {
    const contextPath = getAgentContextPath();
    if (existsSync(contextPath)) {
      await fs.unlink(contextPath);
    }
  } catch (error) {
    console.error('Failed to clear agent contexts:', error);
  }
}
