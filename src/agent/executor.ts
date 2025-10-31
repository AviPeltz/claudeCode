import { sendMessageWithTools, type ContentBlock } from '../services/anthropic.js';
import { ALL_TOOLS, executeTool } from './toolspec.js';
import type { Task } from '../types.js';

const EXECUTOR_SYSTEM_PROMPT = `You are a task executor. For each task, decide which tools to use to complete it.

Be concise in your responses. When you complete a task, just provide the result without extra explanation.

Available tools:
- run_shell: Execute shell commands (node, echo, ls, pwd, cat, grep, find, wc, head, tail)

For calculation tasks like "Calculate 2+2", use: run_shell with command "node -e \"console.log(2+2)\""
For file operations, use appropriate shell commands.`;

export interface ExecutorCallbacks {
  onTaskStart?: (taskId: string) => void;
  onTaskComplete?: (taskId: string, result: string) => void;
  onTaskFail?: (taskId: string, error: string) => void;
  onTaskLog?: (taskId: string, log: string) => void;
}

export async function executeTask(
  task: Task,
  callbacks?: ExecutorCallbacks
): Promise<{ success: boolean; result: string }> {
  try {
    callbacks?.onTaskStart?.(task.id);
    callbacks?.onTaskLog?.(task.id, `Starting: ${task.description}`);

    const messages: Array<{ role: string; content: string | any[] }> = [
      {
        role: 'user',
        content: `Complete this task: ${task.description}`,
      },
    ];

    let iterations = 0;
    const maxIterations = 5; // Prevent infinite loops

    while (iterations < maxIterations) {
      iterations++;

      const response = await sendMessageWithTools(
        messages,
        ALL_TOOLS,
        EXECUTOR_SYSTEM_PROMPT
      );

      // Check if there are tool uses
      const toolUses = response.content.filter((block) => block.type === 'tool_use');
      const textBlocks = response.content.filter((block) => block.type === 'text');

      if (toolUses.length === 0) {
        // No tools to use, task is complete
        const finalText = textBlocks
          .map((block) => (block as any).text)
          .join('\n');
        
        callbacks?.onTaskLog?.(task.id, `Result: ${finalText}`);
        callbacks?.onTaskComplete?.(task.id, finalText);
        
        return { success: true, result: finalText };
      }

      // Execute tools and collect results
      const toolResults: any[] = [];

      for (const toolUse of toolUses) {
        const tool = toolUse as any;
        callbacks?.onTaskLog?.(
          task.id,
          `Executing: ${tool.name}(${JSON.stringify(tool.input)})`
        );

        try {
          const result = await executeTool(tool.name, tool.input);
          callbacks?.onTaskLog?.(task.id, `→ ${result}`);

          toolResults.push({
            type: 'tool_result',
            tool_use_id: tool.id,
            content: result,
          });
        } catch (error) {
          const errorMsg = error instanceof Error ? error.message : 'Unknown error';
          callbacks?.onTaskLog?.(task.id, `Error: ${errorMsg}`);
          
          toolResults.push({
            type: 'tool_result',
            tool_use_id: tool.id,
            content: `Error: ${errorMsg}`,
            is_error: true,
          });
        }
      }

      // Add assistant message and tool results to conversation
      messages.push({
        role: 'assistant',
        content: response.content,
      });

      messages.push({
        role: 'user',
        content: toolResults,
      });

      // Check if we should continue or stop
      if (response.stopReason === 'end_turn') {
        // Extract final answer from text blocks
        const finalText = textBlocks
          .map((block) => (block as any).text)
          .join('\n');
        
        if (finalText.trim()) {
          callbacks?.onTaskComplete?.(task.id, finalText);
          return { success: true, result: finalText };
        }
      }
    }

    // Max iterations reached
    const msg = 'Task execution reached maximum iterations';
    callbacks?.onTaskFail?.(task.id, msg);
    return { success: false, result: msg };

  } catch (error) {
    const errorMsg = error instanceof Error ? error.message : 'Unknown error';
    callbacks?.onTaskLog?.(task.id, `Error: ${errorMsg}`);
    callbacks?.onTaskFail?.(task.id, errorMsg);
    return { success: false, result: errorMsg };
  }
}

export async function executeTasks(
  tasks: Task[],
  callbacks?: ExecutorCallbacks
): Promise<void> {
  for (const task of tasks) {
    if (task.status === 'pending') {
      await executeTask(task, callbacks);
    }
  }
}

