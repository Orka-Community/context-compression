import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { OpenAIAdapter } from '@orka-js/openai';
import { SummaryMemory, type CompressResult } from '@orka-js/memory-store';
import { ReActAgent, createCompactConversationTool, COMPACT_CONVERSATION_PROMPT_ADDITION, type Tool } from '@orka-js/agent';

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

const PORT = process.env.PORT || 4010;

// Initialize LLM
const llm = new OpenAIAdapter({
  apiKey: process.env.OPENAI_API_KEY!,
  model: 'gpt-4o-mini',
});

// Initialize SummaryMemory with high limit (we'll compress manually)
const memory = new SummaryMemory({
  llm,
  maxMessages: 100,
  progressiveCompression: true,
  summaryMaxLength: 500,
});

// Track compression events for metrics
interface CompressionEvent {
  timestamp: number;
  messagesCompressed: number;
  tokensSaved: number;
  summary: string;
  reason: string;
}

const compressionHistory: CompressionEvent[] = [];
let totalMessagesCompressed = 0;
let totalTokensSaved = 0;

// Create the compact conversation tool
const compactTool = createCompactConversationTool({
  compress: async (): Promise<CompressResult> => {
    const result = await memory.compress();
    
    if (result.success) {
      compressionHistory.push({
        timestamp: result.compressedAt,
        messagesCompressed: result.messagesCompressed,
        tokensSaved: result.tokensSaved,
        summary: result.summary,
        reason: result.reason,
      });
      totalMessagesCompressed += result.messagesCompressed;
      totalTokensSaved += result.tokensSaved;
    }
    
    return result;
  },
});

// Additional demo tools
const searchTool: Tool = {
  name: 'search',
  description: 'Search for information on a topic',
  parameters: [
    { name: 'query', type: 'string', description: 'Search query', required: true },
  ],
  execute: async (input) => {
    const query = input.query as string;
    // Simulated search results
    const results = [
      `Found information about "${query}": This is a comprehensive overview...`,
      `Key facts: ${query} is an important topic with many aspects to consider.`,
      `Related topics include various subtopics and related concepts.`,
    ];
    return { output: results.join('\n') };
  },
};

const calculatorTool: Tool = {
  name: 'calculator',
  description: 'Perform mathematical calculations',
  parameters: [
    { name: 'expression', type: 'string', description: 'Math expression to evaluate', required: true },
  ],
  execute: async (input) => {
    try {
      const expr = input.expression as string;
      // Simple safe eval for basic math
      const result = Function(`"use strict"; return (${expr.replace(/[^0-9+\-*/().]/g, '')})`)();
      return { output: `Result: ${result}` };
    } catch {
      return { output: 'Error: Could not evaluate expression', error: 'Invalid expression' };
    }
  },
};

// Create the agent with compression capability
const agent = new ReActAgent({
  llm,
  goal: 'Help users with complex tasks while managing context efficiently',
  tools: [compactTool, searchTool, calculatorTool],
  systemPrompt: `You are a helpful AI assistant demonstrating autonomous context compression.

${COMPACT_CONVERSATION_PROMPT_ADDITION}

You have access to:
- compact_conversation: Compress conversation history when needed
- search: Search for information
- calculator: Perform calculations

Be proactive about using compact_conversation when:
1. The conversation has gone through multiple topics
2. You're about to start a significantly different task
3. You notice the context is getting long

Always explain when and why you're compressing the context.`,
  maxSteps: 10,
});

// API Routes

// Health check
app.get('/api/health', (_, res) => {
  res.json({ status: 'ok', timestamp: Date.now() });
});

// Chat endpoint
app.post('/api/chat', async (req, res) => {
  try {
    const { message } = req.body;
    
    if (!message) {
      return res.status(400).json({ error: 'Message is required' });
    }

    // Add user message to memory
    await memory.addMessage({ role: 'user', content: message });

    // Run the agent
    const result = await agent.run(message);

    // Add assistant response to memory
    await memory.addMessage({ role: 'assistant', content: result.output });

    res.json({
      response: result.output,
      steps: result.steps,
      toolsUsed: result.toolsUsed,
      messageCount: memory.getMessageCount(),
      hasSummary: !!memory.getSummary(),
    });
  } catch (error) {
    console.error('Chat error:', error);
    res.status(500).json({ error: 'Failed to process message' });
  }
});

// Get metrics
app.get('/api/metrics', (_, res) => {
  res.json({
    messageCount: memory.getMessageCount(),
    totalMessagesCompressed,
    totalTokensSaved,
    compressionCount: compressionHistory.length,
    currentSummary: memory.getSummary(),
    compressionHistory: compressionHistory.slice(-10), // Last 10 events
  });
});

// Manual compression trigger
app.post('/api/compress', async (req, res) => {
  try {
    const { reason } = req.body;
    const result = await memory.compress();
    
    if (result.success) {
      compressionHistory.push({
        timestamp: result.compressedAt,
        messagesCompressed: result.messagesCompressed,
        tokensSaved: result.tokensSaved,
        summary: result.summary,
        reason: reason || 'Manual trigger',
      });
      totalMessagesCompressed += result.messagesCompressed;
      totalTokensSaved += result.tokensSaved;
    }

    res.json(result);
  } catch (error) {
    console.error('Compression error:', error);
    res.status(500).json({ error: 'Failed to compress' });
  }
});

// Clear conversation
app.delete('/api/clear', (_, res) => {
  memory.clear();
  compressionHistory.length = 0;
  totalMessagesCompressed = 0;
  totalTokensSaved = 0;
  res.json({ success: true, message: 'Conversation cleared' });
});

// Get conversation history
app.get('/api/history', (_, res) => {
  res.json({
    messages: memory.getHistory(),
    recentMessages: memory.getRecentMessages(),
    summary: memory.getSummary(),
    stats: memory.getSummaryStats(),
  });
});

app.listen(PORT, () => {
  console.log(`🗜️ Context Compression API running on http://localhost:${PORT}`);
});
