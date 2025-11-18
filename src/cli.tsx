#!/usr/bin/env node
import React from 'react';
import { render } from 'ink';
import { config } from 'dotenv';
import { App } from './components/App.js';
import { AgentDashboard } from './components/AgentDashboard.js';
import { ClaudeSession } from './components/ClaudeSession.js';
import { agentManager } from './services/agent-manager.js';
import { executeWithClaudeCode, isClaudeCodeAvailable, getClaudeCodeVersion } from './services/claude-code-wrapper.js';

// Load environment variables
config({ path: '.env.local' });

// Check for API key
if (!process.env.ANTHROPIC_API_KEY) {
  console.error('Error: ANTHROPIC_API_KEY environment variable is not set');
  console.error('Please set it in .env.local or export ANTHROPIC_API_KEY=your_api_key');
  process.exit(1);
}

const args = process.argv.slice(2);
const command = args[0];
const subcommand = args[1];

function showHelp() {
  const cyan = '\x1b[36m';
  const green = '\x1b[32m';
  const yellow = '\x1b[33m';
  const blue = '\x1b[34m';
  const magenta = '\x1b[35m';
  const gray = '\x1b[90m';
  const bold = '\x1b[1m';
  const reset = '\x1b[0m';
  const dim = '\x1b[2m';

  console.log(`
${cyan}╔════════════════════════════════════════════════════════════════════╗
║                                                                    ║
║           ${bold}✨ SUPERSET${reset}${cyan} - Multi-Agent CLI Tool ✨                ║
║                                                                    ║
╚════════════════════════════════════════════════════════════════════╝${reset}

${bold}USAGE${reset}
  ${dim}$${reset} superset ${gray}[command] [options]${reset}

${bold}COMMANDS${reset}

  ${green}Interactive Session${reset}
    ${cyan}claude${reset} ${yellow}[name]${reset}              ${dim}Start interactive session (custom implementation)${reset}
                                 ${dim}Auto-captures all context to .agent-context.json${reset}
    ${cyan}cc${reset} ${yellow}<prompt>${reset}                ${dim}Run REAL Claude Code CLI (one-shot)${reset}
                                 ${dim}Uses official Claude Code installation${reset}

  ${green}Agent Management${reset}
    ${cyan}agent create${reset} ${yellow}[name]${reset}        ${dim}Create a new background agent${reset}
    ${cyan}agent list${reset}                 ${dim}List all agents with their status${reset}
    ${cyan}agent run${reset} ${yellow}<id> <task>${reset}      ${dim}Execute a task on a specific agent${reset}
    ${cyan}agent stop${reset} ${yellow}<id>${reset}            ${dim}Stop a running agent${reset}
    ${cyan}agent stop-all${reset}             ${dim}Stop all running agents${reset}
    ${cyan}agent delete${reset} ${yellow}<id>${reset}          ${dim}Delete an agent permanently${reset}

  ${green}Monitoring${reset}
    ${cyan}dashboard${reset}                  ${dim}Launch TUI dashboard to monitor all agents${reset}

  ${green}Help${reset}
    ${cyan}-h${reset}, ${cyan}--help${reset}                ${dim}Show this help message${reset}

${bold}EXAMPLES${reset}
  ${dim}# Start an interactive Claude Code session${reset}
  ${dim}$${reset} superset claude ${yellow}"My Coding Session"${reset}

  ${dim}# Create and run a background agent${reset}
  ${dim}$${reset} superset agent create ${yellow}"Research Bot"${reset}
  ${dim}$${reset} superset agent run ${yellow}abc123 "Analyze data.csv"${reset}

  ${dim}# Monitor all agents in real-time${reset}
  ${dim}$${reset} superset dashboard

${bold}AGENT STATUS INDICATORS${reset}
  ${green}●${reset} idle       ${dim}Ready to receive tasks${reset}
  ${blue}◉${reset} running    ${dim}Actively processing${reset}
  ${yellow}◌${reset} waiting    ${dim}Waiting for tool execution${reset}
  ${magenta}✖${reset} error      ${dim}Encountered an error${reset}
  ${gray}○${reset} stopped    ${dim}Manually stopped${reset}

${bold}CONTEXT PERSISTENCE${reset}
  ${dim}All agent conversations are automatically saved to${reset} ${cyan}.agent-context.json${reset}
  ${dim}View sessions in the dashboard or continue them later${reset}

${bold}LEARN MORE${reset}
  ${cyan}QUICKSTART.md${reset}           ${dim}Quick start guide${reset}
  ${cyan}MULTI_AGENT_README.md${reset}   ${dim}Full documentation${reset}
  ${cyan}CLAUDE_SESSION_GUIDE.md${reset} ${dim}Interactive session guide${reset}
`);
}

async function main() {
  if (command === '-h' || command === '--help' || command === 'help') {
    showHelp();
  } else if (command === 'cc') {
    // Use REAL Claude Code CLI
    const available = await isClaudeCodeAvailable();
    if (!available) {
      console.error('❌ Claude Code CLI not found');
      console.error('Install it from: https://claude.ai/download');
      process.exit(1);
    }

    const version = await getClaudeCodeVersion();
    console.log(`✅ Using Claude Code ${version || 'unknown version'}\n`);

    const prompt = args.slice(1).join(' ');
    if (!prompt) {
      console.error('Usage: superset cc "<your prompt>"');
      console.error('Example: superset cc "List files in current directory"');
      process.exit(1);
    }

    console.log(`Prompt: ${prompt}\n`);
    console.log('Running...\n');

    try {
      const result = await executeWithClaudeCode(prompt, {
        outputFormat: 'text',
        workingDirectory: process.cwd(),
      });

      if (result.exitCode === 0) {
        console.log(result.output);
      } else {
        console.error('❌ Claude Code execution failed');
        if (result.error) {
          console.error(result.error);
        }
        process.exit(result.exitCode);
      }
    } catch (error) {
      console.error('❌ Error:', error instanceof Error ? error.message : error);
      process.exit(1);
    }
  } else if (command === 'claude') {
    // Start Claude Code session with context capture
    const sessionName = subcommand || `Claude-${Date.now()}`;
    const agent = agentManager.createAgent({
      name: sessionName,
      metadata: { type: 'claude-session' }
    });
    console.log(`Starting Claude Code session: ${agent.name}`);
    console.log(`Agent ID: ${agent.id}`);
    console.log(`Context will be saved to .agent-context.json\n`);

    render(<ClaudeSession agentId={agent.id} agentName={agent.name} />);
  } else if (command === 'agent') {
    await handleAgentCommand(subcommand, args.slice(2));
  } else if (command === 'dashboard') {
    // Show TUI dashboard
    render(<AgentDashboard />);
  } else if (!command) {
    // Default: run the original interactive app
    render(<App />);
  } else {
    console.error(`Unknown command: ${command}`);
    console.log('Run "superset --help" for usage information');
    process.exit(1);
  }
}

async function handleAgentCommand(subcommand: string, args: string[]) {
  switch (subcommand) {
    case 'create': {
      const name = args[0] || 'Agent-' + Date.now();
      const agent = agentManager.createAgent({ name });
      console.log(`✓ Created agent: ${agent.name} (ID: ${agent.id})`);
      console.log(`  Run with: superset agent run ${agent.id} "your task"`);
      break;
    }

    case 'list': {
      const agents = agentManager.getAllAgents();
      if (agents.length === 0) {
        console.log('No agents found');
        console.log('Create one with: superset agent create <name>');
      } else {
        console.log(`\nFound ${agents.length} agent(s):\n`);
        for (const agent of agents) {
          const statusIcon = {
            idle: '●',
            running: '◉',
            waiting: '◌',
            error: '✖',
            stopped: '○',
          }[agent.status];

          console.log(`  ${statusIcon} ${agent.name}`);
          console.log(`     ID: ${agent.id}`);
          console.log(`     Status: ${agent.status}`);
          console.log(`     Messages: ${agent.messages.length}`);
          console.log(`     Created: ${agent.createdAt.toLocaleString()}`);
          console.log(`     Last activity: ${agent.lastActivityAt.toLocaleString()}`);
          if (agent.error) {
            console.log(`     Error: ${agent.error}`);
          }
          console.log('');
        }
      }
      break;
    }

    case 'run': {
      const agentId = args[0];
      const task = args.slice(1).join(' ');

      if (!agentId || !task) {
        console.error('Usage: superset agent run <agent-id> <task>');
        process.exit(1);
      }

      const agent = agentManager.getAgent(agentId);
      if (!agent) {
        console.error(`Agent ${agentId} not found`);
        console.log('List agents with: superset agent list');
        process.exit(1);
      }

      console.log(`Running task on agent ${agent.name}...`);
      console.log(`Task: ${task}\n`);

      // Set up callbacks for live updates
      agentManager.setCallbacks({
        onStatusChange: (id, status) => {
          console.log(`[${new Date().toLocaleTimeString()}] Status: ${status}`);
        },
        onMessage: (id, message) => {
          if (message.role === 'assistant') {
            const content =
              typeof message.content === 'string'
                ? message.content
                : JSON.stringify(message.content, null, 2);
            console.log(`\n[Assistant]:\n${content}\n`);
          }
        },
        onError: (id, error) => {
          console.error(`Error: ${error}`);
        },
      });

      await agentManager.runAgentTask(agentId, task);
      console.log('\nTask completed!');
      console.log(`View dashboard: superset dashboard`);
      break;
    }

    case 'delete': {
      const agentId = args[0];
      if (!agentId) {
        console.error('Usage: superset agent delete <agent-id>');
        process.exit(1);
      }

      const agent = agentManager.getAgent(agentId);
      if (!agent) {
        console.error(`Agent ${agentId} not found`);
        process.exit(1);
      }

      agentManager.deleteAgent(agentId);
      console.log(`✓ Deleted agent: ${agent.name}`);
      break;
    }

    case 'stop': {
      const agentId = args[0];
      if (!agentId) {
        console.error('Usage: superset agent stop <agent-id>');
        process.exit(1);
      }

      agentManager.stopAgent(agentId);
      console.log(`✓ Stopped agent: ${agentId}`);
      break;
    }

    case 'stop-all': {
      const agents = agentManager.getAllAgents();
      const runningAgents = agents.filter(
        agent => agent.status === 'running' || agent.status === 'waiting'
      );

      if (runningAgents.length === 0) {
        console.log('No running agents to stop');
        break;
      }

      console.log(`Stopping ${runningAgents.length} agent(s)...\n`);

      for (const agent of runningAgents) {
        agentManager.stopAgent(agent.id);
        console.log(`  ✓ Stopped: ${agent.name} (${agent.id.slice(0, 8)})`);
      }

      console.log(`\n✓ Stopped ${runningAgents.length} agent(s)`);
      break;
    }

    default:
      console.log('Agent commands:');
      console.log('  create [name]           - Create a new agent');
      console.log('  list                    - List all agents');
      console.log('  run <id> <task>         - Run a task on an agent');
      console.log('  stop <id>               - Stop an agent');
      console.log('  stop-all                - Stop all running agents');
      console.log('  delete <id>             - Delete an agent');
      console.log('\nOther commands:');
      console.log('  dashboard               - Show TUI dashboard');
      console.log('  (no command)            - Run interactive mode');
  }
}

main().catch((error) => {
  console.error('Error:', error);
  process.exit(1);
});
