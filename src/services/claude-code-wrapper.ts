import { spawn } from 'child_process';
import { promisify } from 'util';
import { exec } from 'child_process';

const execAsync = promisify(exec);

export interface ClaudeCodeOptions {
  systemPrompt?: string;
  model?: string;
  tools?: string[];
  outputFormat?: 'text' | 'json' | 'stream-json';
  workingDirectory?: string;
}

export interface ClaudeCodeResponse {
  output: string;
  error?: string;
  exitCode: number;
}

/**
 * Execute a task using the REAL Claude Code CLI
 */
export async function executeWithClaudeCode(
  prompt: string,
  options: ClaudeCodeOptions = {}
): Promise<ClaudeCodeResponse> {
  const {
    systemPrompt,
    model,
    tools,
    outputFormat = 'text',
    workingDirectory = process.cwd(),
  } = options;

  // Build command arguments
  const args = [
    '--print', // Non-interactive mode
    '--output-format', outputFormat,
    '--dangerously-skip-permissions', // Skip permission prompts for automation
  ];

  if (systemPrompt) {
    args.push('--system-prompt', systemPrompt);
  }

  if (model) {
    args.push('--model', model);
  }

  if (tools && tools.length > 0) {
    args.push('--tools', tools.join(','));
  }

  // Add the prompt
  args.push(prompt);

  return new Promise((resolve, reject) => {
    const claudeProcess = spawn('claude', args, {
      cwd: workingDirectory,
      stdio: ['pipe', 'pipe', 'pipe'],
    });

    let stdout = '';
    let stderr = '';

    claudeProcess.stdout.on('data', (data) => {
      stdout += data.toString();
    });

    claudeProcess.stderr.on('data', (data) => {
      stderr += data.toString();
    });

    claudeProcess.on('close', (code) => {
      resolve({
        output: stdout,
        error: stderr || undefined,
        exitCode: code || 0,
      });
    });

    claudeProcess.on('error', (error) => {
      reject(new Error(`Failed to spawn Claude Code: ${error.message}`));
    });

    // Handle timeout (30 seconds default)
    const timeout = setTimeout(() => {
      claudeProcess.kill();
      reject(new Error('Claude Code execution timed out'));
    }, 30000);

    claudeProcess.on('close', () => {
      clearTimeout(timeout);
    });
  });
}

/**
 * Stream responses from Claude Code in real-time
 */
export async function* streamClaudeCode(
  prompt: string,
  options: ClaudeCodeOptions = {}
): AsyncGenerator<string, void, unknown> {
  const {
    systemPrompt,
    model,
    tools,
    workingDirectory = process.cwd(),
  } = options;

  const args = [
    '--print',
    '--output-format', 'stream-json',
    '--include-partial-messages',
  ];

  if (systemPrompt) {
    args.push('--system-prompt', systemPrompt);
  }

  if (model) {
    args.push('--model', model);
  }

  if (tools && tools.length > 0) {
    args.push('--tools', tools.join(','));
  }

  args.push(prompt);

  const claudeProcess = spawn('claude', args, {
    cwd: workingDirectory,
    stdio: ['pipe', 'pipe', 'pipe'],
  });

  // Buffer for incomplete JSON lines
  let buffer = '';

  for await (const chunk of claudeProcess.stdout) {
    buffer += chunk.toString();
    const lines = buffer.split('\n');
    buffer = lines.pop() || '';

    for (const line of lines) {
      if (line.trim()) {
        try {
          const data = JSON.parse(line);
          if (data.type === 'partial' || data.type === 'message') {
            yield data.content || '';
          }
        } catch (e) {
          // Skip malformed JSON
        }
      }
    }
  }

  // Process remaining buffer
  if (buffer.trim()) {
    try {
      const data = JSON.parse(buffer);
      if (data.type === 'partial' || data.type === 'message') {
        yield data.content || '';
      }
    } catch (e) {
      // Skip malformed JSON
    }
  }
}

/**
 * Check if Claude Code CLI is available
 */
export async function isClaudeCodeAvailable(): Promise<boolean> {
  try {
    await execAsync('which claude');
    return true;
  } catch {
    return false;
  }
}

/**
 * Get Claude Code version
 */
export async function getClaudeCodeVersion(): Promise<string | null> {
  try {
    const { stdout } = await execAsync('claude --version');
    return stdout.trim();
  } catch {
    return null;
  }
}
