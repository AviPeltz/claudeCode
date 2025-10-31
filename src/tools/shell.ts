import { exec } from 'child_process';
import { promisify } from 'util';

const execAsync = promisify(exec);

const ALLOWED_COMMANDS = [
  'node',
  'echo',
  'ls',
  'pwd',
  'cat',
  'grep',
  'find',
  'wc',
  'head',
  'tail',
];

const TIMEOUT_MS = 30000; // 30 seconds

export interface ShellResult {
  stdout: string;
  stderr: string;
  exitCode: number;
}

function isCommandAllowed(command: string): boolean {
  const firstWord = command.trim().split(/\s+/)[0];
  return ALLOWED_COMMANDS.includes(firstWord);
}

export async function runShellCommand(command: string): Promise<ShellResult> {
  if (!isCommandAllowed(command)) {
    throw new Error(
      `Command not allowed. Permitted commands: ${ALLOWED_COMMANDS.join(', ')}`
    );
  }

  try {
    const { stdout, stderr } = await execAsync(command, {
      timeout: TIMEOUT_MS,
      maxBuffer: 1024 * 1024, // 1MB
      cwd: process.cwd(),
    });

    return {
      stdout: stdout.trim(),
      stderr: stderr.trim(),
      exitCode: 0,
    };
  } catch (error: any) {
    return {
      stdout: error.stdout?.trim() || '',
      stderr: error.stderr?.trim() || error.message,
      exitCode: error.code || 1,
    };
  }
}

