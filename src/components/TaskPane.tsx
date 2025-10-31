import React from 'react';
import { Box, Text } from 'ink';
import type { Task, TaskStatus } from '../types.js';

interface TaskPaneProps {
  tasks: Task[];
  taskLogs: Record<string, string[]>;
  activeTaskId: string | null;
}

const getStatusSymbol = (status: TaskStatus): string => {
  switch (status) {
    case 'pending':
      return '☐';
    case 'in_progress':
      return '⧗';
    case 'completed':
      return '☑';
    case 'failed':
      return '✗';
    case 'cancelled':
      return '⊘';
  }
};

const getStatusColor = (status: TaskStatus): string => {
  switch (status) {
    case 'pending':
      return 'gray';
    case 'in_progress':
      return 'yellow';
    case 'completed':
      return 'green';
    case 'failed':
      return 'red';
    case 'cancelled':
      return 'gray';
  }
};

export const TaskPane: React.FC<TaskPaneProps> = ({
  tasks,
  taskLogs,
  activeTaskId,
}) => {
  const completedCount = tasks.filter((t) => t.status === 'completed').length;
  const totalCount = tasks.length;
  const progress = totalCount > 0 ? (completedCount / totalCount) * 100 : 0;

  return (
    <Box flexDirection="column" paddingX={1}>
      <Box borderStyle="single" borderColor="magenta" paddingX={1} marginBottom={1}>
        <Text bold color="magenta">
          Tasks ({completedCount}/{totalCount})
        </Text>
      </Box>

      {totalCount > 0 && (
        <Box marginBottom={1} flexDirection="column">
          <Box>
            <Text dimColor>Progress: </Text>
            <Text color="cyan">{progress.toFixed(0)}%</Text>
          </Box>
          <Box>
            <Text>
              {'█'.repeat(Math.floor(progress / 5))}
              {' '.repeat(20 - Math.floor(progress / 5))}
            </Text>
          </Box>
        </Box>
      )}

      {tasks.length === 0 ? (
        <Box paddingY={1}>
          <Text dimColor>No tasks yet</Text>
        </Box>
      ) : (
        <Box flexDirection="column">
          {tasks.map((task, index) => (
            <Box key={task.id} flexDirection="column" marginBottom={1}>
              <Box>
                <Text color={getStatusColor(task.status)}>
                  {getStatusSymbol(task.status)}{' '}
                </Text>
                <Text
                  color={getStatusColor(task.status)}
                  dimColor={task.status === 'cancelled'}
                  bold={task.id === activeTaskId}
                >
                  {task.description}
                </Text>
              </Box>

              {taskLogs[task.id] && taskLogs[task.id].length > 0 && (
                <Box paddingLeft={3} flexDirection="column">
                  {taskLogs[task.id].slice(-3).map((log, logIndex) => (
                    <Text key={logIndex} dimColor>
                      {log}
                    </Text>
                  ))}
                </Box>
              )}
            </Box>
          ))}
        </Box>
      )}

      {tasks.length > 0 && (
        <Box marginTop={1}>
          <Text dimColor>
            Commands: /addtask, /completetask, /canceltask
          </Text>
        </Box>
      )}
    </Box>
  );
};

