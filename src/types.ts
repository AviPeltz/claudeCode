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
