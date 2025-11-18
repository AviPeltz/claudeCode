# Superset - Quick Start Guide

## Installation

```bash
npm install
npm run build
npm link
```

## Basic Commands

```bash
# Show help
superset -h

# Start interactive Claude Code session (auto-captures context)
superset claude "Session Name"

# Create an agent
superset agent create "My Agent"

# List all agents
superset agent list

# Run a task
superset agent run <agent-id> "Your task here"

# View dashboard
superset dashboard

# Delete an agent
superset agent delete <agent-id>
```

## Quick Example

### Option 1: Interactive Claude Code Session

```bash
# Start an interactive session (like regular Claude Code)
superset claude "My Coding Session"

# Chat interactively - all context auto-saved to .agent-context.json
# Press Ctrl+C to exit when done
```

### Option 2: Background Agents

```bash
# 1. Create an agent
superset agent create "Calculator"
# Output: ✓ Created agent: Calculator (ID: abc123...)

# 2. Run a task
superset agent run abc123 "Calculate 15 * 234"

# 3. View all agents in dashboard
superset dashboard
```

## Key Features

- **Multi-agent**: Run multiple agents simultaneously
- **Persistent context**: All conversations saved to `.agent-context.json`
- **TUI Dashboard**: Real-time monitoring with `superset dashboard`
- **Agent loops**: Agents automatically use tools and iterate until task completion

## What Gets Saved

Every agent conversation is saved with:
- All user messages
- All assistant responses
- Tool calls and results
- Timestamps
- Agent status

## Next Steps

- See `MULTI_AGENT_README.md` for detailed documentation
- Run `superset -h` for command reference
- Try the dashboard with `superset dashboard`
