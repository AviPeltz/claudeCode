# Claude Code Clone - Phase 1

A terminal-based chat interface clone of Claude Code built with TypeScript, React, and Ink.

## Features (Phase 1)

- Interactive chat interface in the terminal
- Streaming responses from Claude API
- Message history
- Clean TUI with Ink components

## Prerequisites

- Node.js >= 18.0.0
- Anthropic API Key

## Installation

```bash
npm install
```

## Setup

Set your Anthropic API key:

```bash
export ANTHROPIC_API_KEY=your_api_key_here
```

## Usage

Development mode:
```bash
npm run dev
```

Build:
```bash
npm run build
```

Run built version:
```bash
npm start
```

## Project Structure

```
src/
├── components/
│   ├── App.tsx           # Main application component
│   ├── MessageList.tsx   # Displays chat messages
│   └── InputBox.tsx      # User input component
├── services/
│   └── anthropic.ts      # Anthropic API integration
├── store.ts              # Zustand state management
├── types.ts              # TypeScript type definitions
└── index.tsx             # Entry point
```

## Next Steps (Future Phases)

- Phase 2: Tool system (Read, Write, Edit, Bash, etc.)
- Phase 3: Advanced features (syntax highlighting, file watching, git integration)
- Phase 4: Multi-turn conversations with tool use
- Phase 5: Context management and token budget tracking
