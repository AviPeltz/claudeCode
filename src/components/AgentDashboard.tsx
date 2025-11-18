import React, { useState, useEffect } from 'react';
import { Box, Text, useInput, useApp } from 'ink';
import { agentManager } from '../services/agent-manager.js';
import type { AgentContext } from '../types.js';

const STATUS_COLORS = {
  idle: 'green',
  running: 'blue',
  waiting: 'yellow',
  error: 'red',
  stopped: 'gray',
} as const;

const STATUS_SYMBOLS = {
  idle: '●',
  running: '◉',
  waiting: '◌',
  error: '✖',
  stopped: '○',
} as const;

const STATUS_LABELS = {
  idle: 'IDLE',
  running: 'RUNNING',
  waiting: 'WAITING',
  error: 'ERROR',
  stopped: 'STOPPED',
} as const;

interface AgentCardProps {
  agent: AgentContext;
  isSelected: boolean;
}

const formatTime = (date: Date): string => {
  const now = new Date();
  const diff = now.getTime() - date.getTime();
  const seconds = Math.floor(diff / 1000);
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);

  if (days > 0) return `${days}d ago`;
  if (hours > 0) return `${hours}h ago`;
  if (minutes > 0) return `${minutes}m ago`;
  if (seconds > 10) return `${seconds}s ago`;
  return 'just now';
};

const AgentCard: React.FC<AgentCardProps> = ({ agent, isSelected }) => {
  const statusColor = STATUS_COLORS[agent.status];
  const statusSymbol = STATUS_SYMBOLS[agent.status];
  const statusLabel = STATUS_LABELS[agent.status];

  // Get last message for preview
  const lastMessage = agent.messages[agent.messages.length - 1];
  const lastUserMessage = [...agent.messages].reverse().find(m => m.role === 'user');
  const lastAssistantMessage = [...agent.messages].reverse().find(m => m.role === 'assistant');

  const isClaudeSession = agent.metadata?.type === 'claude-session';

  return (
    <Box
      flexDirection="column"
      borderStyle={isSelected ? 'double' : 'round'}
      borderColor={isSelected ? 'cyan' : 'gray'}
      paddingX={2}
      paddingY={1}
      marginBottom={1}
    >
      {/* Header */}
      <Box justifyContent="space-between" marginBottom={1}>
        <Box>
          <Text bold color="cyan">
            {isSelected ? '▶ ' : '  '}
            {agent.name}
          </Text>
          {isClaudeSession && (
            <Text color="magenta"> [SESSION]</Text>
          )}
        </Box>
        <Box>
          <Text color={statusColor} bold>
            {statusSymbol} {statusLabel}
          </Text>
        </Box>
      </Box>

      {/* Stats Row */}
      <Box marginBottom={1} gap={2}>
        <Box>
          <Text dimColor>ID: </Text>
          <Text color="yellow">{agent.id.slice(0, 8)}</Text>
        </Box>
        <Box>
          <Text dimColor>Messages: </Text>
          <Text color="cyan">{agent.messages.length}</Text>
        </Box>
        <Box>
          <Text dimColor>Updated: </Text>
          <Text color="green">{formatTime(agent.lastActivityAt)}</Text>
        </Box>
      </Box>

      {/* Current Task */}
      {agent.currentTask && (
        <Box marginBottom={1}>
          <Text color="yellow">⚡ {agent.currentTask}</Text>
        </Box>
      )}

      {/* Error */}
      {agent.error && (
        <Box marginBottom={1} borderStyle="round" borderColor="red" paddingX={1}>
          <Text color="red">✖ {agent.error}</Text>
        </Box>
      )}

      {/* Conversation Preview */}
      {agent.messages.length > 0 ? (
        <Box flexDirection="column" marginTop={1}>
          <Text dimColor>─── Latest Activity ───</Text>

          {lastUserMessage && (
            <Box flexDirection="column" marginTop={1}>
              <Text color="green" bold>
                ❯ USER
              </Text>
              <Text>
                {typeof lastUserMessage.content === 'string'
                  ? lastUserMessage.content.slice(0, 80) + (lastUserMessage.content.length > 80 ? '...' : '')
                  : '[tool result]'}
              </Text>
            </Box>
          )}

          {lastAssistantMessage && (
            <Box flexDirection="column" marginTop={1}>
              <Text color="blue" bold>
                ◉ ASSISTANT
              </Text>
              <Text>
                {typeof lastAssistantMessage.content === 'string'
                  ? lastAssistantMessage.content.slice(0, 80) + (lastAssistantMessage.content.length > 80 ? '...' : '')
                  : lastAssistantMessage.toolUses && lastAssistantMessage.toolUses.length > 0
                  ? `[using ${lastAssistantMessage.toolUses.length} tool(s)]`
                  : '[response]'}
              </Text>
            </Box>
          )}
        </Box>
      ) : (
        <Box marginTop={1}>
          <Text dimColor italic>
            No conversation yet
          </Text>
        </Box>
      )}
    </Box>
  );
};

export const AgentDashboard: React.FC = () => {
  const { exit } = useApp();
  const [agents, setAgents] = useState<AgentContext[]>([]);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [refreshCounter, setRefreshCounter] = useState(0);

  // Refresh agent list periodically
  useEffect(() => {
    const loadAgents = () => {
      const allAgents = agentManager.getAllAgents();
      setAgents(allAgents);
    };

    loadAgents();
    const interval = setInterval(() => {
      loadAgents();
      setRefreshCounter((c) => c + 1);
    }, 1000);

    return () => clearInterval(interval);
  }, []);

  useInput((input, key) => {
    if (input === 'q' || (key.ctrl && input === 'c')) {
      exit();
    } else if (key.upArrow) {
      setSelectedIndex((prev) => Math.max(0, prev - 1));
    } else if (key.downArrow) {
      setSelectedIndex((prev) => Math.min(agents.length - 1, prev + 1));
    }
  });

  // Calculate stats
  const stats = {
    total: agents.length,
    idle: agents.filter(a => a.status === 'idle').length,
    running: agents.filter(a => a.status === 'running').length,
    waiting: agents.filter(a => a.status === 'waiting').length,
    error: agents.filter(a => a.status === 'error').length,
    stopped: agents.filter(a => a.status === 'stopped').length,
    sessions: agents.filter(a => a.metadata?.type === 'claude-session').length,
    totalMessages: agents.reduce((sum, a) => sum + a.messages.length, 0),
  };

  return (
    <Box flexDirection="column" padding={1}>
      {/* Header */}
      <Box flexDirection="column" borderStyle="double" borderColor="cyan" paddingX={2} paddingY={1} marginBottom={1}>
        <Box justifyContent="center" marginBottom={1}>
          <Text bold color="cyan">
            ✨ SUPERSET AGENT DASHBOARD ✨
          </Text>
        </Box>

        {/* Stats Bar */}
        <Box justifyContent="space-between">
          <Box gap={1}>
            <Box>
              <Text dimColor>Total: </Text>
              <Text bold color="cyan">{stats.total}</Text>
            </Box>
            {stats.running > 0 && (
              <Box>
                <Text color="blue">◉ {stats.running}</Text>
              </Box>
            )}
            {stats.waiting > 0 && (
              <Box>
                <Text color="yellow">◌ {stats.waiting}</Text>
              </Box>
            )}
            {stats.idle > 0 && (
              <Box>
                <Text color="green">● {stats.idle}</Text>
              </Box>
            )}
            {stats.error > 0 && (
              <Box>
                <Text color="red">✖ {stats.error}</Text>
              </Box>
            )}
            {stats.stopped > 0 && (
              <Box>
                <Text color="gray">○ {stats.stopped}</Text>
              </Box>
            )}
          </Box>

          <Box gap={2}>
            {stats.sessions > 0 && (
              <Box>
                <Text color="magenta">{stats.sessions} session(s)</Text>
              </Box>
            )}
            <Box>
              <Text dimColor>{stats.totalMessages} total messages</Text>
            </Box>
          </Box>
        </Box>
      </Box>

      {/* Agent List */}
      {agents.length === 0 ? (
        <Box
          flexDirection="column"
          alignItems="center"
          justifyContent="center"
          padding={4}
          borderStyle="round"
          borderColor="yellow"
        >
          <Text color="yellow" bold>
            📭 No agents found
          </Text>
          <Box marginTop={1}>
            <Text dimColor>
              Get started with:
            </Text>
          </Box>
          <Box marginTop={1}>
            <Text color="cyan">
              superset claude "My Session"
            </Text>
          </Box>
          <Text dimColor>or</Text>
          <Text color="cyan">
            superset agent create "My Agent"
          </Text>
        </Box>
      ) : (
        <Box flexDirection="column">
          {agents.map((agent, idx) => (
            <AgentCard
              key={agent.id}
              agent={agent}
              isSelected={idx === selectedIndex}
            />
          ))}
        </Box>
      )}

      {/* Footer */}
      <Box marginTop={1} borderStyle="single" borderColor="gray" paddingX={2} paddingY={0}>
        <Box justifyContent="space-between" width="100%">
          <Text dimColor>
            ↑↓ Navigate • Q Quit
          </Text>
          <Text dimColor>
            Auto-refresh • {refreshCounter}
          </Text>
        </Box>
      </Box>
    </Box>
  );
};
