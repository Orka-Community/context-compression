import type { Tool } from '@orka-js/agent';

export const searchTool: Tool = {
  name: 'search',
  description: 'Search for information on a topic',
  parameters: [
    { name: 'query', type: 'string', description: 'Search query', required: true },
  ],
  execute: async (input) => {
    const query = input.query as string;
    const results = [
      `Found information about "${query}": This is a comprehensive overview...`,
      `Key facts: ${query} is an important topic with many aspects to consider.`,
      `Related topics include various subtopics and related concepts.`,
    ];
    return { output: results.join('\n') };
  },
};

export const calculatorTool: Tool = {
  name: 'calculator',
  description: 'Perform mathematical calculations',
  parameters: [
    { name: 'expression', type: 'string', description: 'Math expression to evaluate', required: true },
  ],
  execute: async (input) => {
    try {
      const expr = input.expression as string;
      const result = Function(`"use strict"; return (${expr.replace(/[^0-9+\-*/().]/g, '')})`)();
      return { output: `Result: ${result}` };
    } catch {
      return { output: 'Error: Could not evaluate expression', error: 'Invalid expression' };
    }
  },
};
