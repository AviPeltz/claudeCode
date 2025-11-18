export interface Message {
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
}

export type TaskStatus = 'pending' | 'in_progress' | 'completed' | 'failed' | 'cancelled';

export interface Task {
  id: string;
  description: string;
  status: TaskStatus;
  createdAt: Date;
  completedAt?: Date;
}

export interface AppState {
  messages: Message[];
  isStreaming: boolean;
  currentStreamContent: string;
  tasks: Task[];
  activeTaskId: string | null;
  taskLogs: Record<string, string[]>;
  addMessage: (message: Message) => void;
  setStreaming: (streaming: boolean) => void;
  updateStreamContent: (content: string) => void;
  clearStreamContent: () => void;
  addTask: (task: Task) => void;
  updateTask: (id: string, updates: Partial<Task>) => void;
  setActiveTask: (id: string | null) => void;
  addTaskLog: (taskId: string, log: string) => void;
  clearTasks: () => void;
  restoreSession: (messages: Message[], tasks: Task[], taskLogs: Record<string, string[]>) => void;
}

// Multi-agent types
export type AgentStatus = 'idle' | 'running' | 'waiting' | 'error' | 'stopped';

export interface AgentMessage {
  role: 'user' | 'assistant';
  content: string | any[];
  timestamp: Date;
  toolUses?: Array<{ name: string; input: any }>;
  toolResults?: Array<{ name: string; result: any }>;
}

export interface AgentContext {
  id: string;
  name: string;
  status: AgentStatus;
  messages: AgentMessage[];
  createdAt: Date;
  lastActivityAt: Date;
  currentTask?: string;
  error?: string;
  metadata?: Record<string, any>;
}

export interface MultiAgentState {
  agents: Record<string, AgentContext>;
  activeAgentId: string | null;
  addAgent: (agent: AgentContext) => void;
  updateAgent: (id: string, updates: Partial<AgentContext>) => void;
  removeAgent: (id: string) => void;
  setActiveAgent: (id: string | null) => void;
  addAgentMessage: (agentId: string, message: AgentMessage) => void;
  restoreAgents: (agents: Record<string, AgentContext>) => void;
}
