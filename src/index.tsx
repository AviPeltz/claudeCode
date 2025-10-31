#!/usr/bin/env node
import React from 'react';
import { render } from 'ink';
import { config } from 'dotenv';
import { App } from './components/App.js';

// Load environment variables from .env.local
config({ path: '.env.local' });

// Check for API key
if (!process.env.ANTHROPIC_API_KEY) {
  console.error('Error: ANTHROPIC_API_KEY environment variable is not set');
  console.error('Please set it in .env.local or export ANTHROPIC_API_KEY=your_api_key');
  process.exit(1);
}

// Render the app
render(<App />);
