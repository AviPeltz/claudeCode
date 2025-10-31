import fs from 'fs/promises';
import path from 'path';
import { existsSync } from 'fs';
import type { Task, Message } from '../types.js';

interface SessionData {
  tasks: Task[];
  messages: Message[];
  taskLogs: Record<string, string[]>;
  timestamp: string;
}

const SESSION_DIR = '.claude-code';
const SESSION_FILE = 'session.json';

function getSessionPath(): string {
  return path.join(process.cwd(), SESSION_DIR, SESSION_FILE);
}

async function ensureSessionDir(): Promise<void> {
  const dir = path.join(process.cwd(), SESSION_DIR);
  if (!existsSync(dir)) {
    await fs.mkdir(dir, { recursive: true });
  }
}

export async function saveSession(
  tasks: Task[],
  messages: Message[],
  taskLogs: Record<string, string[]>
): Promise<void> {
  try {
    await ensureSessionDir();
    
    const sessionData: SessionData = {
      tasks,
      messages,
      taskLogs,
      timestamp: new Date().toISOString(),
    };
    
    await fs.writeFile(
      getSessionPath(),
      JSON.stringify(sessionData, null, 2),
      'utf-8'
    );
  } catch (error) {
    console.error('Failed to save session:', error);
  }
}

export async function loadSession(): Promise<SessionData | null> {
  try {
    const sessionPath = getSessionPath();
    
    if (!existsSync(sessionPath)) {
      return null;
    }
    
    const content = await fs.readFile(sessionPath, 'utf-8');
    const data = JSON.parse(content) as SessionData;
    
    // Convert date strings back to Date objects
    data.tasks = data.tasks.map((task) => ({
      ...task,
      createdAt: new Date(task.createdAt),
      completedAt: task.completedAt ? new Date(task.completedAt) : undefined,
    }));
    
    data.messages = data.messages.map((msg) => ({
      ...msg,
      timestamp: new Date(msg.timestamp),
    }));
    
    return data;
  } catch (error) {
    console.error('Failed to load session:', error);
    return null;
  }
}

export async function clearSession(): Promise<void> {
  try {
    const sessionPath = getSessionPath();
    if (existsSync(sessionPath)) {
      await fs.unlink(sessionPath);
    }
  } catch (error) {
    console.error('Failed to clear session:', error);
  }
}

