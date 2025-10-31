import { create } from 'zustand';
import type { AppState, Message, Task } from './types.js';
import { saveSession } from './services/persistence.js';

// Helper to trigger persistence after state changes
function persistState(state: AppState) {
  // Save in background, don't block
  saveSession(state.tasks, state.messages, state.taskLogs).catch((err) => {
    console.error('Failed to persist state:', err);
  });
}

export const useStore = create<AppState>((set) => ({
  messages: [],
  isStreaming: false,
  currentStreamContent: '',
  tasks: [],
  activeTaskId: null,
  taskLogs: {},

  addMessage: (message: Message) =>
    set((state) => {
      const newState = { messages: [...state.messages, message] };
      persistState({ ...state, ...newState });
      return newState;
    }),

  setStreaming: (streaming: boolean) =>
    set({ isStreaming: streaming }),

  updateStreamContent: (content: string) =>
    set({ currentStreamContent: content }),

  clearStreamContent: () =>
    set({ currentStreamContent: '' }),

  addTask: (task: Task) =>
    set((state) => {
      const newState = { tasks: [...state.tasks, task] };
      persistState({ ...state, ...newState });
      return newState;
    }),

  updateTask: (id: string, updates: Partial<Task>) =>
    set((state) => {
      const newState = {
        tasks: state.tasks.map((task) =>
          task.id === id ? { ...task, ...updates } : task
        ),
      };
      persistState({ ...state, ...newState });
      return newState;
    }),

  setActiveTask: (id: string | null) =>
    set({ activeTaskId: id }),

  addTaskLog: (taskId: string, log: string) =>
    set((state) => {
      const newState = {
        taskLogs: {
          ...state.taskLogs,
          [taskId]: [...(state.taskLogs[taskId] || []), log],
        },
      };
      persistState({ ...state, ...newState });
      return newState;
    }),

  clearTasks: () =>
    set({ tasks: [], activeTaskId: null, taskLogs: {} }),

  restoreSession: (messages: Message[], tasks: Task[], taskLogs: Record<string, string[]>) =>
    set({ messages, tasks, taskLogs }),
}));
