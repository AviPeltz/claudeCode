import { create } from 'zustand';
import type { MultiAgentState, AgentContext, AgentMessage } from '../types.js';

export const useAgentStore = create<MultiAgentState>((set) => ({
  agents: {},
  activeAgentId: null,

  addAgent: (agent: AgentContext) =>
    set((state) => ({
      agents: { ...state.agents, [agent.id]: agent },
    })),

  updateAgent: (id: string, updates: Partial<AgentContext>) =>
    set((state) => ({
      agents: {
        ...state.agents,
        [id]: { ...state.agents[id], ...updates },
      },
    })),

  removeAgent: (id: string) =>
    set((state) => {
      const newAgents = { ...state.agents };
      delete newAgents[id];
      return {
        agents: newAgents,
        activeAgentId: state.activeAgentId === id ? null : state.activeAgentId,
      };
    }),

  setActiveAgent: (id: string | null) =>
    set({ activeAgentId: id }),

  addAgentMessage: (agentId: string, message: AgentMessage) =>
    set((state) => {
      const agent = state.agents[agentId];
      if (!agent) return state;

      return {
        agents: {
          ...state.agents,
          [agentId]: {
            ...agent,
            messages: [...agent.messages, message],
            lastActivityAt: new Date(),
          },
        },
      };
    }),

  restoreAgents: (agents: Record<string, AgentContext>) =>
    set({ agents }),
}));
