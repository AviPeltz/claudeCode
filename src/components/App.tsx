import React, { useCallback, useEffect } from 'react';
import { Box, Text } from 'ink';
import { useStore } from '../store.js';
import { MessageList } from './MessageList.js';
import { InputBox } from './InputBox.js';
import { sendMessage } from '../services/anthropic.js';
import { extractTasks } from '../agent/planner.js';
import { executeTask } from '../agent/executor.js';
import { loadSession } from '../services/persistence.js';

export const App: React.FC = () => {
  const {
    messages,
    isStreaming,
    currentStreamContent,
    tasks,
    taskLogs,
    activeTaskId,
    addMessage,
    setStreaming,
    updateStreamContent,
    clearStreamContent,
    addTask,
    updateTask,
    setActiveTask,
    addTaskLog,
    restoreSession,
  } = useStore();

  // Clear session on mount (start fresh each time)
  useEffect(() => {
    // Reset to empty state on startup
    restoreSession([], [], {});
  }, [restoreSession]);

  const handleSubmit = useCallback(
    async (userInput: string) => {
      // Handle task commands
      if (userInput.startsWith('/addtask ')) {
        const description = userInput.substring(9).trim();
        if (description) {
          const task = {
            id: `task-${Date.now()}`,
            description,
            status: 'pending' as const,
            createdAt: new Date(),
          };
          addTask(task);
        }
        return;
      }

      if (userInput.startsWith('/completetask ')) {
        const taskId = userInput.substring(14).trim();
        const task = tasks.find((t) => t.id === taskId || t.description.includes(taskId));
        if (task) {
          updateTask(task.id, { status: 'completed', completedAt: new Date() });
        }
        return;
      }

      if (userInput.startsWith('/canceltask ')) {
        const taskId = userInput.substring(12).trim();
        const task = tasks.find((t) => t.id === taskId || t.description.includes(taskId));
        if (task) {
          updateTask(task.id, { status: 'cancelled' });
        }
        return;
      }

      // Check if user is requesting to make a todo list
      const lowerInput = userInput.toLowerCase();
      const shouldExecute = lowerInput.includes('then do your todos') || lowerInput.includes('do your todos');
      
      if (lowerInput.includes('make a todo list') || lowerInput.includes('create a task list')) {
        setStreaming(true);
        try {
          const extractedTasks = await extractTasks(userInput);
          extractedTasks.forEach((task) => addTask(task));
          
          // Add a confirmation message
          const confirmMessage = {
            role: 'assistant' as const,
            content: `Created ${extractedTasks.length} tasks. ${
              shouldExecute
                ? 'Starting execution...'
                : 'Use "then do your todos" to execute them.'
            }`,
            timestamp: new Date(),
          };
          addMessage(confirmMessage);

          // If requested, execute the tasks
          if (shouldExecute) {
            for (const task of extractedTasks) {
              setActiveTask(task.id);
              updateTask(task.id, { status: 'in_progress' });

              const result = await executeTask(task, {
                onTaskStart: (taskId) => {
                  updateTask(taskId, { status: 'in_progress' });
                },
                onTaskLog: (taskId, log) => {
                  addTaskLog(taskId, log);
                },
                onTaskComplete: (taskId, result) => {
                  updateTask(taskId, { status: 'completed', completedAt: new Date() });
                },
                onTaskFail: (taskId, error) => {
                  updateTask(taskId, { status: 'failed' });
                },
              });
            }
            setActiveTask(null);
            
            const doneMessage = {
              role: 'assistant' as const,
              content: 'All tasks completed!',
              timestamp: new Date(),
            };
            addMessage(doneMessage);
          }
        } catch (error) {
          const errorMessage = {
            role: 'assistant' as const,
            content: `Error creating tasks: ${error instanceof Error ? error.message : 'Unknown error'}`,
            timestamp: new Date(),
          };
          addMessage(errorMessage);
        } finally {
          setStreaming(false);
        }
        return;
      }

      // Check if user wants to execute existing todos
      if (shouldExecute && tasks.length > 0) {
        setStreaming(true);
        try {
          const pendingTasks = tasks.filter((t) => t.status === 'pending');
          
          if (pendingTasks.length === 0) {
            const msg = {
              role: 'assistant' as const,
              content: 'No pending tasks to execute.',
              timestamp: new Date(),
            };
            addMessage(msg);
            setStreaming(false);
            return;
          }

          for (const task of pendingTasks) {
            setActiveTask(task.id);
            updateTask(task.id, { status: 'in_progress' });

            await executeTask(task, {
              onTaskStart: (taskId) => {
                updateTask(taskId, { status: 'in_progress' });
              },
              onTaskLog: (taskId, log) => {
                addTaskLog(taskId, log);
              },
              onTaskComplete: (taskId, result) => {
                updateTask(taskId, { status: 'completed', completedAt: new Date() });
              },
              onTaskFail: (taskId, error) => {
                updateTask(taskId, { status: 'failed' });
              },
            });
          }
          
          setActiveTask(null);
          
          const doneMessage = {
            role: 'assistant' as const,
            content: 'All tasks completed!',
            timestamp: new Date(),
          };
          addMessage(doneMessage);
        } catch (error) {
          const errorMessage = {
            role: 'assistant' as const,
            content: `Error executing tasks: ${error instanceof Error ? error.message : 'Unknown error'}`,
            timestamp: new Date(),
          };
          addMessage(errorMessage);
        } finally {
          setStreaming(false);
        }
        return;
      }

      // Add user message
      const userMessage = {
        role: 'user' as const,
        content: userInput,
        timestamp: new Date(),
      };
      addMessage(userMessage);

      // Start streaming
      setStreaming(true);
      clearStreamContent();

      try {
        const response = await sendMessage(
          [...messages, userMessage],
          (content) => {
            updateStreamContent(content);
          }
        );

        // Add assistant message
        const assistantMessage = {
          role: 'assistant' as const,
          content: response,
          timestamp: new Date(),
        };
        addMessage(assistantMessage);
      } catch (error) {
        const errorMessage = {
          role: 'assistant' as const,
          content: `Error: ${error instanceof Error ? error.message : 'Unknown error'}`,
          timestamp: new Date(),
        };
        addMessage(errorMessage);
      } finally {
        setStreaming(false);
        clearStreamContent();
      }
    },
    [messages, tasks, addMessage, setStreaming, updateStreamContent, clearStreamContent, addTask, updateTask, setActiveTask, addTaskLog]
  );

  return (
    <Box flexDirection="column" padding={1}>
      <Box borderStyle="bold" borderColor="cyan" paddingX={2} marginBottom={1}>
        <Text bold color="cyan">
          Claude Code CLI
        </Text>
      </Box>

      <MessageList
        messages={messages}
        streamingContent={currentStreamContent}
        isStreaming={isStreaming}
        tasks={tasks}
        taskLogs={taskLogs}
        activeTaskId={activeTaskId}
      />

      <InputBox onSubmit={handleSubmit} disabled={isStreaming} />

      <Box marginTop={1}>
        <Text dimColor>
          Press Ctrl+C to exit | API Key: {process.env.ANTHROPIC_API_KEY ? '✓' : '✗'}
        </Text>
      </Box>
    </Box>
  );
};
