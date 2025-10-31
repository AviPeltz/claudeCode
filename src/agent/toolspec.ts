import type Anthropic from '@anthropic-ai/sdk';
import { runShellCommand } from '../tools/shell.js';
import { readFile, writeFile, listDirectory, searchFiles } from '../tools/fs.js';
import { prepareEdit, applyEdit } from '../tools/code.js';

export interface ToolDefinition {
  name: string;
  description: string;
  input_schema: {
    type: 'object';
    properties: Record<string, any>;
    required: string[];
  };
}

export const SHELL_TOOL: ToolDefinition = {
  name: 'run_shell',
  description:
    'Execute a shell command. Allowed commands: node, echo, ls, pwd, cat, grep, find, wc, head, tail. Use this to run calculations, check files, etc.',
  input_schema: {
    type: 'object',
    properties: {
      command: {
        type: 'string',
        description: 'The shell command to execute',
      },
    },
    required: ['command'],
  },
};

export const READ_FILE_TOOL: ToolDefinition = {
  name: 'read_file',
  description: 'Read the contents of a file in the workspace.',
  input_schema: {
    type: 'object',
    properties: {
      path: {
        type: 'string',
        description: 'The path to the file to read (relative to workspace root)',
      },
    },
    required: ['path'],
  },
};

export const WRITE_FILE_TOOL: ToolDefinition = {
  name: 'write_file',
  description: 'Write content to a file in the workspace. Creates the file if it does not exist.',
  input_schema: {
    type: 'object',
    properties: {
      path: {
        type: 'string',
        description: 'The path to the file to write (relative to workspace root)',
      },
      content: {
        type: 'string',
        description: 'The content to write to the file',
      },
    },
    required: ['path', 'content'],
  },
};

export const LIST_DIR_TOOL: ToolDefinition = {
  name: 'list_directory',
  description: 'List files and directories in a given directory.',
  input_schema: {
    type: 'object',
    properties: {
      path: {
        type: 'string',
        description: 'The directory path to list (relative to workspace root, defaults to ".")',
      },
    },
    required: [],
  },
};

export const SEARCH_FILES_TOOL: ToolDefinition = {
  name: 'search_files',
  description: 'Search for files matching a regex pattern in the workspace.',
  input_schema: {
    type: 'object',
    properties: {
      pattern: {
        type: 'string',
        description: 'Regular expression pattern to match file names',
      },
      directory: {
        type: 'string',
        description: 'Directory to search in (defaults to ".")',
      },
    },
    required: ['pattern'],
  },
};

export const PREPARE_EDIT_TOOL: ToolDefinition = {
  name: 'prepare_edit',
  description: 'Prepare an edit to a file by replacing old text with new text. Returns a diff preview. Use apply_edit to apply it.',
  input_schema: {
    type: 'object',
    properties: {
      path: {
        type: 'string',
        description: 'The path to the file to edit',
      },
      old_string: {
        type: 'string',
        description: 'The exact text to replace',
      },
      new_string: {
        type: 'string',
        description: 'The new text to replace it with',
      },
    },
    required: ['path', 'old_string', 'new_string'],
  },
};

export const APPLY_EDIT_TOOL: ToolDefinition = {
  name: 'apply_edit',
  description: 'Apply a previously prepared edit using its diff ID.',
  input_schema: {
    type: 'object',
    properties: {
      diff_id: {
        type: 'string',
        description: 'The diff ID returned from prepare_edit',
      },
    },
    required: ['diff_id'],
  },
};

export const ALL_TOOLS: ToolDefinition[] = [
  SHELL_TOOL,
  READ_FILE_TOOL,
  WRITE_FILE_TOOL,
  LIST_DIR_TOOL,
  SEARCH_FILES_TOOL,
  PREPARE_EDIT_TOOL,
  APPLY_EDIT_TOOL,
];

export async function executeTool(
  toolName: string,
  input: Record<string, any>
): Promise<string> {
  switch (toolName) {
    case 'run_shell':
      const result = await runShellCommand(input.command);
      if (result.exitCode !== 0) {
        return `Error (exit code ${result.exitCode}):\n${result.stderr}`;
      }
      return result.stdout || '(no output)';

    case 'read_file':
      const content = await readFile(input.path);
      return content;

    case 'write_file':
      await writeFile(input.path, input.content);
      return `Successfully wrote to ${input.path}`;

    case 'list_directory':
      const files = await listDirectory(input.path || '.');
      return files
        .map((f) => `${f.isDirectory ? '[DIR]' : '[FILE]'} ${f.path}`)
        .join('\n');

    case 'search_files':
      const matches = await searchFiles(input.pattern, input.directory || '.');
      return matches.length > 0
        ? matches.join('\n')
        : 'No files found matching pattern';

    case 'prepare_edit':
      const { diffId, diff } = await prepareEdit(
        input.path,
        input.old_string,
        input.new_string
      );
      return `Diff preview for ${input.path}:\n${diff}\n\nTo apply this edit, use apply_edit with diff_id: ${diffId}`;

    case 'apply_edit':
      await applyEdit(input.diff_id);
      return `Edit applied successfully`;

    default:
      throw new Error(`Unknown tool: ${toolName}`);
  }
}

