import Anthropic from '@anthropic-ai/sdk';
import type { Message } from '../types.js';
import type { ToolDefinition } from '../agent/toolspec.js';

let client: Anthropic | null = null;

function getClient(): Anthropic {
  if (!client) {
    client = new Anthropic({
      apiKey: process.env.ANTHROPIC_API_KEY || '',
    });
  }
  return client;
}

export async function sendMessage(
  messages: Message[],
  onStream: (text: string) => void
): Promise<string> {
  const formattedMessages = messages.map((msg) => ({
    role: msg.role,
    content: msg.content,
  }));

  let fullResponse = '';

  const stream = await getClient().messages.stream({
    model: 'claude-sonnet-4-20250514',
    max_tokens: 8096,
    messages: formattedMessages,
  });

  for await (const chunk of stream) {
    if (
      chunk.type === 'content_block_delta' &&
      chunk.delta.type === 'text_delta'
    ) {
      fullResponse += chunk.delta.text;
      onStream(fullResponse);
    }
  }

  return fullResponse;
}

export interface ToolUseBlock {
  type: 'tool_use';
  id: string;
  name: string;
  input: Record<string, any>;
}

export interface TextBlock {
  type: 'text';
  text: string;
}

export type ContentBlock = ToolUseBlock | TextBlock;

export async function sendMessageWithTools(
  messages: Array<{ role: string; content: string | any[] }>,
  tools: ToolDefinition[],
  systemPrompt?: string,
  onStream?: (text: string) => void
): Promise<{ content: ContentBlock[]; stopReason: string }> {
  const response = await getClient().messages.create({
    model: 'claude-sonnet-4-20250514',
    max_tokens: 8096,
    system: systemPrompt,
    messages: messages as any,
    tools: tools as any,
  });

  return {
    content: response.content as ContentBlock[],
    stopReason: response.stop_reason || 'end_turn',
  };
}
