export interface CompressionEvent {
  timestamp: number;
  messagesCompressed: number;
  tokensSaved: number;
  summary: string;
  reason: string;
}

export interface ChatRequest {
  message: string;
}

export interface ChatResponse {
  response: string;
  steps: unknown[];
  toolsUsed: string[];
  messageCount: number;
  hasSummary: boolean;
}

export interface MetricsResponse {
  messageCount: number;
  totalMessagesCompressed: number;
  totalTokensSaved: number;
  compressionCount: number;
  currentSummary: string | null;
  compressionHistory: CompressionEvent[];
}

export interface CompressRequest {
  reason?: string;
}

export interface HistoryResponse {
  messages: unknown[];
  recentMessages: unknown[];
  summary: string;
  stats: unknown;
}
