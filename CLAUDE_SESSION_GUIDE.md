# Claude Session Guide

## Overview

The `superset claude` command starts an interactive Claude Code session where all context is automatically captured and saved to `.agent-context.json`.

## Quick Start

```bash
superset claude "My Session Name"
```

This will:
1. Create a new agent automatically
2. Launch an interactive Claude Code terminal interface
3. Auto-save every message, tool call, and result to `.agent-context.json`
4. Allow you to interact naturally with Claude

## Features

### Automatic Context Capture

Every interaction is saved:
- ✅ Your messages
- ✅ Claude's responses
- ✅ Tool executions (shell commands, file operations)
- ✅ Tool results
- ✅ Timestamps
- ✅ Agent status

### Full Tool Support

The session has access to all tools:
- `run_shell` - Execute shell commands
- `list_directory` - List files and directories
- `read_file` - Read file contents
- `write_file` - Create/update files
- And more...

### Interactive Experience

```
╔═════════════════════════════════════════════╗
║ Claude Code Session - My Session Name      ║
║ Agent ID: abc12345 | Messages: 6           ║
╚═════════════════════════════════════════════╝

❯ USER
Create a Python script that prints hello world

◉ ASSISTANT
I'll create a simple Python script for you.

[run_shell] echo 'print("Hello, World!")' > hello.py

◉ ASSISTANT
I've created hello.py with a simple hello world script.

───────────────────────────────────────────────
❯ [Type your message... (Ctrl+C to exit)]
───────────────────────────────────────────────
Context auto-saved to .agent-context.json
```

## Workflow Examples

### Example 1: Development Session

```bash
# Start a coding session
superset claude "Web App Development"

# In the session:
> Create a simple Express server
> Add a /health endpoint
> Write tests for the endpoints

# Exit with Ctrl+C
# Context is saved!
```

### Example 2: Multiple Sessions

```bash
# Terminal 1: Frontend work
superset claude "Frontend Development"

# Terminal 2: Backend work
superset claude "Backend Development"

# Terminal 3: Monitor both
superset dashboard
```

All sessions are independent agents with separate contexts!

### Example 3: Resume Session

```bash
# Initial session
superset claude "Data Analysis"
> Analyze sales data from sales.csv
# Exit with Ctrl+C

# Later: List agents to find the session
superset agent list

# Continue the conversation
superset agent run <agent-id> "Now create a visualization"

# Or view in dashboard
superset dashboard
```

## Session vs Background Agents

### Claude Session (`superset claude`)
- **Interactive** - Real-time chat interface
- **Best for** - Active development, exploration, pair programming
- **Context** - Auto-saved after every message
- **Exit** - Ctrl+C

### Background Agent (`superset agent run`)
- **Non-interactive** - Give task, get result
- **Best for** - Batch processing, automation, scripted tasks
- **Context** - Auto-saved after task completion
- **Exit** - Automatic when task completes

## Viewing Session History

### In Dashboard

```bash
superset dashboard
```

Navigate with ↑↓ arrows to see all your sessions with:
- Status (idle, running, etc.)
- Message count
- Recent conversation preview
- Last activity time

### In Agent Context File

```bash
cat .agent-context.json | jq '.agents[] | select(.metadata.type=="claude-session")'
```

This shows all Claude sessions with full conversation history.

## Tips & Best Practices

### 1. Name Your Sessions Meaningfully

```bash
# Good
superset claude "API Integration - OAuth"
superset claude "Bug Fix - User Login"

# Less helpful
superset claude
```

### 2. Use Multiple Sessions for Complex Projects

```bash
superset claude "Project Setup"      # Terminal 1
superset claude "Feature - Auth"     # Terminal 2
superset claude "Tests"              # Terminal 3
superset dashboard                    # Terminal 4 (monitoring)
```

### 3. Archive Important Sessions

```bash
# Save a session's context
superset agent list | grep "Important Session"
# Note the ID, then export:
cat .agent-context.json | jq '.agents["<agent-id>"]' > session-backup.json
```

### 4. Clean Up Old Sessions

```bash
# List all sessions
superset agent list

# Delete old ones
superset agent delete <agent-id>
```

## Advanced Usage

### Session Metadata

Sessions are marked with `type: "claude-session"` in metadata:

```json
{
  "id": "abc123",
  "name": "My Session",
  "metadata": {
    "type": "claude-session"
  }
}
```

### Programmatic Access

```javascript
import { agentManager } from './services/agent-manager.js';

// Get all Claude sessions
const sessions = agentManager.getAllAgents()
  .filter(agent => agent.metadata?.type === 'claude-session');

// Get session messages
const session = agentManager.getAgent('session-id');
console.log(session.messages);
```

## Troubleshooting

### Session not responding
- Check that ANTHROPIC_API_KEY is set
- Ensure you're connected to the internet
- Check API rate limits

### Context not saving
- Verify write permissions in current directory
- Check `.agent-context.json` exists and is valid JSON
- Look for error messages in the terminal

### Tool execution failing
- Some tools require specific permissions
- Shell commands run with your user privileges
- Check file paths are correct

## Keyboard Shortcuts

- `Enter` - Send message
- `Ctrl+C` - Exit session (saves context)
- `↑` / `↓` - (In dashboard) Navigate between agents

## Next Steps

- Try `superset dashboard` to monitor sessions
- Use `superset agent list` to see all your sessions
- Check `MULTI_AGENT_README.md` for more details
