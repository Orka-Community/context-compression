import { SummaryMemory, type CompressResult, type BaseLLM } from '@orka-js/memory-store';
import { OpenAIAdapter } from '@orka-js/openai';
import { config } from '../config/env.js';
import type { CompressionEvent } from '../types/index.js';

function createBaseLLM(adapter: OpenAIAdapter): BaseLLM {
  return {
    async generate(prompt: string): Promise<string> {
      const result = await adapter.generate(prompt);
      return result.content;
    },
  };
}

class MemoryService {
  private memory: SummaryMemory;
  private compressionHistory: CompressionEvent[] = [];
  private totalMessagesCompressed = 0;
  private totalTokensSaved = 0;

  constructor() {
    const adapter = new OpenAIAdapter({
      apiKey: config.openaiApiKey,
      model: config.openaiModel,
    });

    const llm = createBaseLLM(adapter);

    this.memory = new SummaryMemory({
      llm,
      maxMessages: 100,
      progressiveCompression: true,
      summaryMaxLength: 500,
    });
  }

  async compress(): Promise<CompressResult> {
    const result = await this.memory.compress();

    if (result.success) {
      this.compressionHistory.push({
        timestamp: result.compressedAt,
        messagesCompressed: result.messagesCompressed,
        tokensSaved: result.tokensSaved,
        summary: result.summary,
        reason: result.reason,
      });
      this.totalMessagesCompressed += result.messagesCompressed;
      this.totalTokensSaved += result.tokensSaved;
    }

    return result;
  }

  async addMessage(role: 'user' | 'assistant', content: string): Promise<void> {
    await this.memory.addMessage({ role, content });
  }

  getHistory() {
    return this.memory.getHistory();
  }

  getRecentMessages() {
    return this.memory.getRecentMessages();
  }

  getSummary() {
    return this.memory.getSummary();
  }

  getSummaryStats() {
    return this.memory.getSummaryStats();
  }

  getMessageCount(): number {
    return this.memory.getMessageCount();
  }

  getMetrics() {
    return {
      messageCount: this.getMessageCount(),
      totalMessagesCompressed: this.totalMessagesCompressed,
      totalTokensSaved: this.totalTokensSaved,
      compressionCount: this.compressionHistory.length,
      currentSummary: this.getSummary(),
      compressionHistory: this.compressionHistory.slice(-10),
    };
  }

  clear(): void {
    this.memory.clear();
    this.compressionHistory = [];
    this.totalMessagesCompressed = 0;
    this.totalTokensSaved = 0;
  }

  getMemoryInstance(): SummaryMemory {
    return this.memory;
  }
}

export const memoryService = new MemoryService();
