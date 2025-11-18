# Running REAL Claude Code Within Superset

## ✅ What's Implemented

You can now run the **official Claude Code CLI** from within Superset using:

```bash
superset cc "<your prompt>"
```

This executes the real Claude Code installation at `/Users/avipeltz/.local/bin/claude`

## 🔧 How It Works

### Architecture

```
superset cc "prompt"
    ↓
claude-code-wrapper.ts
    ↓
spawn('claude', ['--print', '--dangerously-skip-permissions', prompt])
    ↓
Official Claude Code CLI
    ↓
Returns result to Superset
```

### Key Features

- ✅ **Real Claude Code**: Uses your actual Claude Code installation
- ✅ **Version Detection**: Shows Claude Code version before running
- ✅ **Non-Interactive Mode**: Uses `--print` flag
- ✅ **Permission Bypass**: Uses `--dangerously-skip-permissions` for automation
- ✅ **Working Directory**: Runs in current directory

## 🚀 Usage Examples

###Basic Usage

```bash
# Simple question
superset cc "What is 2+2?"

# File operations
superset cc "List files in the current directory"

# Code generation
superset cc "Create a Python script that sorts a list"

# Direct test with real Claude
claude --print --dangerously-skip-permissions "What is 2+2?"
```

### Advanced Options

The wrapper supports additional options (in code):

```typescript
executeWithClaudeCode(prompt, {
  systemPrompt: "You are a helpful assistant",
  model: "sonnet",  // or "opus", "haiku"
  tools: ["Bash", "Edit", "Read"],  // Specific tools only
  outputFormat: "json",  // or "text", "stream-json"
  workingDirectory: "/path/to/project"
})
```

## 📊 Comparison

| Feature | `superset claude` | `superset cc` |
|---------|-------------------|---------------|
| Implementation | Custom (Claude API) | Official Claude Code |
| Tools | 7 custom tools | Full Claude Code toolset |
| Features | Basic | Advanced (MCP, etc) |
| Context | Saved to .agent-context.json | Not saved |
| Interactive | Yes (TUI) | No (one-shot) |
| Speed | API latency | Local CLI |
| Cost | API tokens | Subscription |

## 🛠️ Technical Details

### Files Created

- `src/services/claude-code-wrapper.ts` - Wrapper for Claude Code CLI
- Integration in `src/cli.tsx` - `cc` command handler

### Functions Available

```typescript
// Execute one-shot command
executeWithClaudeCode(prompt, options)

// Stream responses in real-time
streamClaudeCode(prompt, options)

// Check if Claude Code is installed
isClaudeCodeAvailable()

// Get version
getClaudeCodeVersion()
```

## 🐛 Known Issues & Limitations

### Current Limitations

1. **Timeout Issues**: Some commands may timeout (currently 30s limit)
2. **No Context Persistence**: Results aren't saved to .agent-context.json
3. **No Streaming**: Output shown all at once, not streamed
4. **One-Shot Only**: Can't continue conversations
5. **No Dashboard Integration**: Doesn't appear in `superset dashboard`

### Why Timeouts Happen

- Claude Code may still prompt for permissions internally
- Long-running tasks exceed timeout
- Network latency to Claude API

### Potential Fixes

**Increase timeout:**
```typescript
// In claude-code-wrapper.ts, change:
const timeout = setTimeout(() => {
  claudeProcess.kill();
  reject(new Error('Claude Code execution timed out'));
}, 30000); // ← Increase this (e.g., 120000 for 2 minutes)
```

**Use streaming:**
```typescript
// Use streamClaudeCode instead
for await (const chunk of streamClaudeCode(prompt)) {
  console.log(chunk);
}
```

## 🔮 Future Enhancements

### Possible Additions

1. **Interactive Claude Code Sessions**
   - Create a TUI that wraps real Claude Code
   - Show output in real-time
   - Allow continuation

2. **Context Persistence**
   - Save Claude Code outputs to .agent-context.json
   - Create agents that use real Claude Code backend

3. **Dashboard Integration**
   - Show Claude Code tasks in dashboard
   - Monitor multiple Claude Code instances

4. **Streaming Support**
   - Real-time output display
   - Progress indicators

### Example: Interactive Session

```typescript
// Future implementation idea
superset cc-interactive "Session Name"
  ↓
Spawns real Claude Code in PTY
  ↓
Captures all I/O
  ↓
Shows in TUI like `superset claude`
  ↓
Saves full session to .agent-context.json
```

## 📝 Example Implementation

### Add to Agent Manager

To make agents use real Claude Code:

```typescript
// In agent-manager.ts
async sendMessageWithRealClaudeCode(agentId: string, message: string) {
  const result = await executeWithClaudeCode(message, {
    workingDirectory: process.cwd(),
  });

  this.addMessage(agentId, {
    role: 'user',
    content: message,
    timestamp: new Date(),
  });

  this.addMessage(agentId, {
    role: 'assistant',
    content: result.output,
    timestamp: new Date(),
  });

  return result;
}
```

## 🎯 Recommended Approach

**For Quick Tasks:**
```bash
superset cc "quick question"
```

**For Interactive Work:**
```bash
superset claude "Session Name"  # Uses custom implementation
# OR
claude  # Use official Claude Code directly
```

**For Multi-Agent:**
```bash
superset dashboard  # Monitor all custom agents
```

## 🔗 Resources

- [Claude Code Download](https://claude.ai/download)
- [Claude Code Docs](https://docs.claude.ai/)
- Official CLI: `/Users/avipeltz/.local/bin/claude`

## ⚙️ Configuration

### Environment Variables

```bash
# Your API key for custom implementation
ANTHROPIC_API_KEY=sk-...

# Claude Code uses its own authentication
# Configure via: claude login
```

### Timeout Configuration

Edit `src/services/claude-code-wrapper.ts`:

```typescript
const timeout = setTimeout(() => {
  claudeProcess.kill();
  reject(new Error('Claude Code execution timed out'));
}, 120000); // 2 minutes instead of 30 seconds
```

## 🎉 Summary

You now have **two ways** to use Claude in Superset:

1. **Custom Implementation** (`superset claude`) - Full control, multi-agent, persistent
2. **Real Claude Code** (`superset cc`) - Official product, one-shot commands

Both have their place depending on your needs!
