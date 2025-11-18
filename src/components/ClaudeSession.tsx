import React, { useState, useEffect } from 'react';
import { Box, Text, useInput, useApp } from 'ink';
import TextInput from 'ink-text-input';
import { sendMessageWithTools } from '../services/anthropic.js';
import { ALL_TOOLS, executeTool } from '../agent/toolspec.js';
import { agentManager } from '../services/agent-manager.js';
import type { AgentMessage } from '../types.js';

interface ClaudeSessionProps {
  agentId: string;
  agentName: string;
}

export const ClaudeSession: React.FC<ClaudeSessionProps> = ({ agentId, agentName }) => {
  const { exit } = useApp();
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<Array<{ role: string; content: string; timestamp: Date }>>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');

  useInput((input, key) => {
    if (key.ctrl && input === 'c') {
      exit();
    }
  });

  const handleSubmit = async (value: string) => {
    if (!value.trim() || isProcessing) return;

    const userMessage = value.trim();
    setInput('');

    // Add user message to display
    const userMsg = { role: 'user', content: userMessage, timestamp: new Date() };
    setMessages((prev) => [...prev, userMsg]);

    // Add to agent context
    const agentUserMsg: AgentMessage = {
      role: 'user',
      content: userMessage,
      timestamp: new Date(),
    };
    agentManager.addMessage(agentId, agentUserMsg);
    agentManager.updateAgentStatus(agentId, 'running');

    setIsProcessing(true);
    setStatusMessage('Thinking...');

    try {
      const agent = agentManager.getAgent(agentId);
      if (!agent) {
        throw new Error('Agent not found');
      }

      // Convert agent messages to API format
      const apiMessages = agent.messages.map((msg) => ({
        role: msg.role,
        content: msg.content,
      }));

      // Agentic loop
      let iterations = 0;
      const maxIterations = 10;
      let currentMessages = [...apiMessages];

      while (iterations < maxIterations) {
        iterations++;

        const response = await sendMessageWithTools(
          currentMessages,
          ALL_TOOLS,
          'You are Claude Code, a helpful AI coding assistant. You can execute shell commands, read/write files, and help with coding tasks.'
        );

        // Check for tool uses
        const toolUses = response.content.filter((block) => block.type === 'tool_use');
        const textBlocks = response.content.filter((block) => block.type === 'text');

        // Show text response
        if (textBlocks.length > 0) {
          const responseText = textBlocks.map((block: any) => block.text).join('\n');
          const assistantMsg = { role: 'assistant', content: responseText, timestamp: new Date() };
          setMessages((prev) => [...prev, assistantMsg]);
        }

        // Add assistant message to agent context
        const agentAssistantMsg: AgentMessage = {
          role: 'assistant',
          content: response.content,
          timestamp: new Date(),
          toolUses: toolUses.map((tu: any) => ({
            name: tu.name,
            input: tu.input,
          })),
        };
        agentManager.addMessage(agentId, agentAssistantMsg);

        // If no tool uses, we're done
        if (toolUses.length === 0) {
          break;
        }

        // Execute tools
        setStatusMessage(`Executing ${toolUses.length} tool(s)...`);
        agentManager.updateAgentStatus(agentId, 'waiting');

        const toolResults: any[] = [];
        for (const toolUse of toolUses) {
          const tool = toolUse as any;
          try {
            const result = await executeTool(tool.name, tool.input);
            toolResults.push({
              type: 'tool_result',
              tool_use_id: tool.id,
              content: result,
            });

            // Show tool execution
            const toolMsg = {
              role: 'system',
              content: `[${tool.name}] ${result.slice(0, 100)}${result.length > 100 ? '...' : ''}`,
              timestamp: new Date(),
            };
            setMessages((prev) => [...prev, toolMsg]);
          } catch (error) {
            const errorMsg = error instanceof Error ? error.message : 'Unknown error';
            toolResults.push({
              type: 'tool_result',
              tool_use_id: tool.id,
              content: `Error: ${errorMsg}`,
              is_error: true,
            });
          }
        }

        // Add tool results to agent context
        const toolResultMsg: AgentMessage = {
          role: 'user',
          content: toolResults,
          timestamp: new Date(),
          toolResults: toolResults.map((tr: any) => ({
            name: 'tool_result',
            result: tr.content,
          })),
        };
        agentManager.addMessage(agentId, toolResultMsg);

        // Update messages for next iteration
        currentMessages.push({
          role: 'assistant',
          content: response.content,
        });
        currentMessages.push({
          role: 'user',
          content: toolResults,
        });

        setStatusMessage('Processing...');
        agentManager.updateAgentStatus(agentId, 'running');

        // Check if we should stop
        if (response.stopReason === 'end_turn') {
          break;
        }
      }

      agentManager.updateAgentStatus(agentId, 'idle');
      setStatusMessage('');
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : 'Unknown error';
      const errorMessage = { role: 'error', content: `Error: ${errorMsg}`, timestamp: new Date() };
      setMessages((prev) => [...prev, errorMessage]);
      agentManager.updateAgentStatus(agentId, 'error');
      setStatusMessage('');
    }

    setIsProcessing(false);
  };

  return (
    <Box flexDirection="column" padding={1}>
      <Box borderStyle="double" borderColor="cyan" padding={1} marginBottom={1}>
        <Text bold color="cyan">
          Claude Code Session - {agentName}
        </Text>
        <Text> | </Text>
        <Text dimColor>Agent ID: {agentId.slice(0, 8)}</Text>
        <Text> | </Text>
        <Text dimColor>Messages: {messages.length}</Text>
      </Box>

      <Box flexDirection="column" marginBottom={1} height={20}>
        {messages.slice(-10).map((msg, idx) => (
          <Box key={idx} flexDirection="column" marginBottom={1}>
            <Text
              bold
              color={
                msg.role === 'user'
                  ? 'green'
                  : msg.role === 'assistant'
                  ? 'blue'
                  : msg.role === 'error'
                  ? 'red'
                  : 'yellow'
              }
            >
              {msg.role === 'user' ? '❯' : msg.role === 'assistant' ? '◉' : '◆'} {msg.role.toUpperCase()}
            </Text>
            <Text>{msg.content}</Text>
          </Box>
        ))}
      </Box>

      {statusMessage && (
        <Box marginBottom={1}>
          <Text color="yellow">{statusMessage}</Text>
        </Box>
      )}

      <Box borderStyle="single" padding={1}>
        <Text bold>❯ </Text>
        {isProcessing ? (
          <Text dimColor>Processing...</Text>
        ) : (
          <TextInput
            value={input}
            onChange={setInput}
            onSubmit={handleSubmit}
            placeholder="Type your message... (Ctrl+C to exit)"
          />
        )}
      </Box>

      <Box marginTop={1}>
        <Text dimColor>
          Context auto-saved to .agent-context.json | Press Ctrl+C to exit
        </Text>
      </Box>
    </Box>
  );
};
