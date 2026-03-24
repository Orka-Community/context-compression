import { ReActAgent, createCompactConversationTool, COMPACT_CONVERSATION_PROMPT_ADDITION } from '@orka-js/agent';
import { OpenAIAdapter } from '@orka-js/openai';
import { config } from '../config/env.js';
import { memoryService } from './memory.service.js';
import { searchTool, calculatorTool } from '../tools/index.js';

class AgentService {
  private agent: ReActAgent;

  constructor() {
    const llm = new OpenAIAdapter({
      apiKey: config.openaiApiKey,
      model: config.openaiModel,
    });

    const compactTool = createCompactConversationTool({
      compress: async () => {
        const result = await memoryService.compress();
        return {
          success: result.success,
          reason: result.reason,
          summary: result.summary,
          messagesCompressed: result.messagesCompressed,
          tokensSaved: result.tokensSaved,
          compressedAt: result.compressedAt,
        };
      },
    });

    const agentConfig = {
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
    };

    this.agent = new ReActAgent(agentConfig, llm);
  }

  async run(input: string) {
    return await this.agent.run(input);
  }
}

export const agentService = new AgentService();
