# Multi-Agent CLI Tool

A CLI tool for running multiple Claude agents with conversation context persistence and a TUI dashboard.

## Features

- **Interactive Claude Code Sessions**: Start full-featured Claude Code sessions with `superset claude`
- **Multiple Agents**: Create and manage multiple independent Claude agents
- **Context Persistence**: All conversations are automatically saved to `.agent-context.json`
- **TUI Dashboard**: Interactive terminal dashboard to monitor all agents in real-time
- **Agent Management**: Create, list, run, stop, and delete agents via CLI
- **Live Updates**: Real-time status updates and conversation monitoring
- **Tool Execution**: Agents can execute shell commands, read/write files, and more

## Installation

```bash
npm install
npm run build
npm link  # Makes 'superset' command available globally
```

## Usage

### Start Interactive Claude Code Session

The easiest way to use Superset is with an interactive session:

```bash
# Start an interactive Claude Code session
superset claude "My Coding Session"

# Features:
# - Full Claude Code experience in your terminal
# - Automatic context capture to .agent-context.json
# - Tool execution (shell commands, file operations, etc.)
# - Persistent conversation history
# - Press Ctrl+C to exit
```

All interactions in the session are automatically saved as an agent in `.agent-context.json`. You can later view the session in the dashboard or continue the conversation by running another task on that agent.

### Create an Agent

```bash
# Create an agent with a custom name
superset agent create "My Research Agent"

# Create an agent with auto-generated name
superset agent create
```

### List All Agents

```bash
superset agent list
```

### Run a Task on an Agent

```bash
superset agent run <agent-id> "<task description>"

# Example:
superset agent run TwTOW1d5std1C2W-eu_Sb "Calculate 123 * 456"
```

### View TUI Dashboard

```bash
superset dashboard
```

The dashboard shows:
- All active agents with their current status
- Recent conversation preview for each agent
- Message count and last activity timestamp
- Navigation: Use ↑↓ arrow keys, press 'q' to quit

### Stop an Agent

```bash
superset agent stop <agent-id>
```

### Delete an Agent

```bash
superset agent delete <agent-id>
```

### Run Interactive Mode (Original App)

```bash
superset  # No arguments launches interactive mode
```

## Architecture

### Components

- **Agent Manager** (`src/services/agent-manager.ts`): Core service for managing multiple agents
- **Agent Persistence** (`src/services/agent-persistence.ts`): Saves/loads agent contexts to/from `.agent-context.json`
- **Agent Dashboard** (`src/components/AgentDashboard.tsx`): TUI component for visualizing agents
- **CLI Router** (`src/cli.tsx`): Command-line interface for agent operations
- **Types** (`src/types.ts`): TypeScript interfaces for agents and multi-agent state

### Agent Context Structure

Each agent maintains:
- Unique ID (nanoid)
- Name
- Status: `idle`, `running`, `waiting`, `error`, or `stopped`
- Full message history with timestamps
- Tool use and tool result tracking
- Creation and last activity timestamps
- Optional metadata

### Context Persistence

All agent contexts are automatically saved to `.agent-context.json` in the project root:

```json
{
  "agents": {
    "agent-id-1": {
      "id": "agent-id-1",
      "name": "Agent Name",
      "status": "idle",
      "messages": [...],
      "createdAt": "2025-11-17T...",
      "lastActivityAt": "2025-11-17T..."
    }
  },
  "timestamp": "2025-11-17T...",
  "version": "1.0"
}
```

## Agent Status

- **idle**: Agent is ready to receive tasks
- **running**: Agent is actively processing
- **waiting**: Agent is waiting for tool execution
- **error**: Agent encountered an error
- **stopped**: Agent has been manually stopped

## Example Workflows

### Parallel Agent Execution

```bash
# Create multiple agents
superset agent create "Data Analyzer"
superset agent create "Code Reviewer"
superset agent create "Documentation Writer"

# List to get their IDs
superset agent list

# Run tasks in parallel (in different terminals)
# Terminal 1:
superset agent run <analyzer-id> "Analyze this dataset..."

# Terminal 2:
superset agent run <reviewer-id> "Review this code..."

# Terminal 3:
superset agent run <writer-id> "Write documentation for..."

# Terminal 4: Monitor all agents
superset dashboard
```

### Sequential Agent Tasks

```bash
# Get agent ID
AGENT_ID=$(superset agent create "Worker Agent" | grep -oP 'ID: \K[^ )]+')

# Run multiple tasks sequentially
superset agent run $AGENT_ID "First task"
superset agent run $AGENT_ID "Second task that builds on first"
superset agent run $AGENT_ID "Third task using previous context"

# View full conversation history
superset dashboard
```

## Development

### Project Structure

```
src/
├── cli.tsx                      # CLI entry point
├── index.tsx                    # Interactive mode entry point
├── types.ts                     # TypeScript type definitions
├── components/
│   ├── AgentDashboard.tsx      # TUI dashboard component
│   ├── App.tsx                 # Original interactive app
│   └── ...
├── services/
│   ├── agent-manager.ts        # Multi-agent orchestration
│   ├── agent-persistence.ts    # Context save/load
│   ├── anthropic.ts            # Anthropic API integration
│   └── ...
├── agent/
│   ├── executor.ts             # Task execution logic
│   └── toolspec.ts             # Tool definitions
└── stores/
    └── agent-store.ts          # Zustand store for agent state
```

### Building

```bash
npm run build
```

### Running in Development

```bash
# CLI mode
npm run dev

# Interactive mode
npm run dev:interactive

# Dashboard
npm run dashboard
```

## Troubleshooting

### Command not found: superset
Run `npm link` in the project directory to make the command globally available

### Agent not found
Make sure the agent exists by running `superset agent list`

### Context file corrupted
Delete `.agent-context.json` and recreate your agents

### API key issues
Ensure `ANTHROPIC_API_KEY` is set in `.env.local`

### Uninstall
To remove the global command: `npm run unlink` or `npm unlink -g superset`

## License

MIT
