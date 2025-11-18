import { nanoid } from 'nanoid';
import { sendMessageWithTools } from './anthropic.js';
import { ALL_TOOLS, executeTool } from '../agent/toolspec.js';
import type { AgentContext, AgentMessage, AgentStatus } from '../types.js';
import { saveAgentContexts, loadAgentContexts } from './agent-persistence.js';

export interface AgentConfig {
  name: string;
  systemPrompt?: string;
  tools?: any[];
  metadata?: Record<string, any>;
}

export interface AgentCallbacks {
  onStatusChange?: (agentId: string, status: AgentStatus) => void;
  onMessage?: (agentId: string, message: AgentMessage) => void;
  onError?: (agentId: string, error: string) => void;
}

class AgentManager {
  private agents: Map<string, AgentContext> = new Map();
  private callbacks: AgentCallbacks = {};
  private runningTasks: Map<string, Promise<void>> = new Map();

  constructor() {
    this.loadAgents();
  }

  setCallbacks(callbacks: AgentCallbacks) {
    this.callbacks = callbacks;
  }

  async loadAgents() {
    const contexts = await loadAgentContexts();
    if (contexts) {
      for (const [id, context] of Object.entries(contexts)) {
        this.agents.set(id, context);
      }
    }
  }

  async saveAgents() {
    const agentsObject: Record<string, AgentContext> = {};
    for (const [id, context] of this.agents.entries()) {
      agentsObject[id] = context;
    }
    await saveAgentContexts(agentsObject);
  }

  createAgent(config: AgentConfig): AgentContext {
    const agent: AgentContext = {
      id: nanoid(),
      name: config.name,
      status: 'idle',
      messages: [],
      createdAt: new Date(),
      lastActivityAt: new Date(),
      metadata: config.metadata,
    };

    this.agents.set(agent.id, agent);
    this.saveAgents();
    return agent;
  }

  getAgent(id: string): AgentContext | undefined {
    return this.agents.get(id);
  }

  getAllAgents(): AgentContext[] {
    return Array.from(this.agents.values());
  }

  updateAgentStatus(id: string, status: AgentStatus) {
    const agent = this.agents.get(id);
    if (agent) {
      agent.status = status;
      agent.lastActivityAt = new Date();
      this.callbacks.onStatusChange?.(id, status);
      this.saveAgents();
    }
  }

  addMessage(id: string, message: AgentMessage) {
    const agent = this.agents.get(id);
    if (agent) {
      agent.messages.push(message);
      agent.lastActivityAt = new Date();
      this.callbacks.onMessage?.(id, message);
      this.saveAgents();
    }
  }

  async sendMessage(
    agentId: string,
    userMessage: string,
    systemPrompt?: string
  ): Promise<void> {
    const agent = this.agents.get(agentId);
    if (!agent) {
      throw new Error(`Agent ${agentId} not found`);
    }

    // Add user message
    const userMsg: AgentMessage = {
      role: 'user',
      content: userMessage,
      timestamp: new Date(),
    };
    this.addMessage(agentId, userMsg);
    this.updateAgentStatus(agentId, 'running');

    try {
      // Convert agent messages to API format
      const apiMessages = agent.messages.map((msg) => ({
        role: msg.role,
        content: msg.content,
      }));

      // Agentic loop - continue until no more tool calls
      let iterations = 0;
      const maxIterations = 10;

      while (iterations < maxIterations) {
        iterations++;

        const response = await sendMessageWithTools(
          apiMessages,
          ALL_TOOLS,
          systemPrompt || 'You are a helpful assistant.'
        );

        // Check for tool uses
        const toolUses = response.content.filter((block) => block.type === 'tool_use');
        const textBlocks = response.content.filter((block) => block.type === 'text');

        // Add assistant response
        const assistantMsg: AgentMessage = {
          role: 'assistant',
          content: response.content,
          timestamp: new Date(),
          toolUses: toolUses.map((tu: any) => ({
            name: tu.name,
            input: tu.input,
          })),
        };
        this.addMessage(agentId, assistantMsg);

        // If no tool uses, we're done
        if (toolUses.length === 0) {
          this.updateAgentStatus(agentId, 'idle');
          break;
        }

        // Execute tools
        this.updateAgentStatus(agentId, 'waiting');
        const toolResults: any[] = [];

        for (const toolUse of toolUses) {
          const tool = toolUse as any;
          try {
            const result = await executeTool(tool.name, tool.input);
            toolResults.push({
              type: 'tool_result',
              tool_use_id: tool.id,
              content: result,
            });
          } catch (error) {
            const errorMsg = error instanceof Error ? error.message : 'Unknown error';
            toolResults.push({
              type: 'tool_result',
              tool_use_id: tool.id,
              content: `Error: ${errorMsg}`,
              is_error: true,
            });
          }
        }

        // Add assistant message to API messages
        apiMessages.push({
          role: 'assistant',
          content: response.content,
        });

        // Add tool results
        apiMessages.push({
          role: 'user',
          content: toolResults,
        });

        // Store tool results as a message
        const toolResultMsg: AgentMessage = {
          role: 'user',
          content: toolResults,
          timestamp: new Date(),
          toolResults: toolResults.map((tr: any) => ({
            name: 'tool_result',
            result: tr.content,
          })),
        };
        this.addMessage(agentId, toolResultMsg);

        // Check if we should stop
        if (response.stopReason === 'end_turn') {
          this.updateAgentStatus(agentId, 'idle');
          break;
        }

        this.updateAgentStatus(agentId, 'running');
      }

      if (iterations >= maxIterations) {
        this.updateAgentStatus(agentId, 'error');
        this.callbacks.onError?.(agentId, 'Max iterations reached');
      }
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : 'Unknown error';
      agent.error = errorMsg;
      this.updateAgentStatus(agentId, 'error');
      this.callbacks.onError?.(agentId, errorMsg);
    }
  }

  async runAgentTask(agentId: string, task: string, systemPrompt?: string) {
    const taskPromise = this.sendMessage(agentId, task, systemPrompt);
    this.runningTasks.set(agentId, taskPromise);

    try {
      await taskPromise;
    } finally {
      this.runningTasks.delete(agentId);
    }
  }

  stopAgent(agentId: string) {
    const agent = this.agents.get(agentId);
    if (agent) {
      this.updateAgentStatus(agentId, 'stopped');
    }
  }

  deleteAgent(agentId: string) {
    this.agents.delete(agentId);
    this.saveAgents();
  }
}

// Singleton instance
export const agentManager = new AgentManager();
