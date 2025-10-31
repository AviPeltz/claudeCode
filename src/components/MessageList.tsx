import React from 'react';
import { Box, Text } from 'ink';
import chalk from 'chalk';
import type { Message, Task, TaskStatus } from '../types.js';

// Simple markdown renderer for CLI
function renderMarkdown(text: string): React.ReactNode[] {
  const lines = text.split('\n');
  const elements: React.ReactNode[] = [];

  lines.forEach((line, lineIndex) => {
    // Check for headers (## Title)
    const headerMatch = line.match(/^(#{1,6})\s+(.+)$/);
    if (headerMatch) {
      const level = headerMatch[1].length;
      const headerText = headerMatch[2];
      elements.push(
        <Text key={lineIndex} bold color="cyan">
          {headerText}
        </Text>
      );
      return;
    }

    // Process inline markdown (bold **text**)
    const parts: React.ReactNode[] = [];
    let remainingText = line;
    let partIndex = 0;

    // Match **bold** text
    const boldRegex = /\*\*([^*]+)\*\*/g;
    let lastIndex = 0;
    let match;

    while ((match = boldRegex.exec(line)) !== null) {
      // Add text before the match
      if (match.index > lastIndex) {
        parts.push(
          <Text key={`${lineIndex}-${partIndex++}`}>
            {line.substring(lastIndex, match.index)}
          </Text>
        );
      }
      // Add bold text
      parts.push(
        <Text key={`${lineIndex}-${partIndex++}`} bold>
          {match[1]}
        </Text>
      );
      lastIndex = match.index + match[0].length;
    }

    // Add remaining text
    if (lastIndex < line.length) {
      parts.push(
        <Text key={`${lineIndex}-${partIndex++}`}>
          {line.substring(lastIndex)}
        </Text>
      );
    }

    // If no markdown found, just add the line as is
    if (parts.length === 0) {
      parts.push(<Text key={lineIndex}>{line}</Text>);
    }

    elements.push(
      <Box key={lineIndex} flexDirection="row">
        {parts}
      </Box>
    );
  });

  return elements;
}

interface MessageListProps {
  messages: Message[];
  streamingContent?: string;
  isStreaming?: boolean;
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

export const MessageList: React.FC<MessageListProps> = ({
  messages,
  streamingContent,
  isStreaming,
  tasks,
  taskLogs,
  activeTaskId,
}) => {
  const completedCount = tasks.filter((t) => t.status === 'completed').length;
  const totalCount = tasks.length;
  const progress = totalCount > 0 ? (completedCount / totalCount) * 100 : 0;

  return (
    <Box flexDirection="column" paddingY={1}>
      {messages.map((message, index) => (
        <Box key={index} flexDirection="column" marginBottom={1}>
          <Text bold color={message.role === 'user' ? 'cyan' : 'green'}>
            {message.role === 'user' ? '❯ You' : '❯ Assistant'}
          </Text>
          <Box paddingLeft={2} flexDirection="column">
            {renderMarkdown(message.content)}
          </Box>
        </Box>
      ))}

      {isStreaming && streamingContent && (
        <Box flexDirection="column" marginBottom={1}>
          <Text bold color="green">
            ❯ Assistant
          </Text>
          <Box paddingLeft={2} flexDirection="column">
            {renderMarkdown(streamingContent)}
            <Text color="gray">▊</Text>
          </Box>
        </Box>
      )}

      {tasks.length > 0 && (activeTaskId !== null || tasks.some(t => t.status === 'in_progress')) && (
        <Box flexDirection="column" marginTop={1} marginBottom={1}>
          <Box borderStyle="single" borderColor="magenta" paddingX={1} marginBottom={1}>
            <Text bold color="magenta">
              📋 Tasks ({completedCount}/{totalCount}) - {progress.toFixed(0)}% complete
            </Text>
          </Box>

          {tasks.map((task) => (
            <Box key={task.id} flexDirection="column" marginBottom={1} paddingLeft={2}>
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
    </Box>
  );
};
