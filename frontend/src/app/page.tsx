'use client';

import { useState, useEffect, useRef } from 'react';
import { Send, Trash2, Zap, MessageSquare, TrendingDown, Clock, ChevronDown } from 'lucide-react';

const API_URL = 'http://localhost:4010';

interface Message {
  role: 'user' | 'assistant';
  content: string;
  timestamp: number;
  toolsUsed?: string[];
}

interface Metrics {
  messageCount: number;
  totalMessagesCompressed: number;
  totalTokensSaved: number;
  compressionCount: number;
  currentSummary: string | null;
  compressionHistory: Array<{
    timestamp: number;
    messagesCompressed: number;
    tokensSaved: number;
    summary: string;
    reason: string;
  }>;
}

export default function Home() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [metrics, setMetrics] = useState<Metrics | null>(null);
  const [showMetrics, setShowMetrics] = useState(true);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  useEffect(() => {
    fetchMetrics();
    const interval = setInterval(fetchMetrics, 3000);
    return () => clearInterval(interval);
  }, []);

  const fetchMetrics = async () => {
    try {
      const res = await fetch(`${API_URL}/api/metrics`);
      if (res.ok) {
        const data = await res.json();
        setMetrics(data);
      }
    } catch (error) {
      console.error('Failed to fetch metrics:', error);
    }
  };

  const sendMessage = async () => {
    if (!input.trim() || loading) return;

    const userMessage: Message = {
      role: 'user',
      content: input,
      timestamp: Date.now(),
    };

    setMessages(prev => [...prev, userMessage]);
    setInput('');
    setLoading(true);

    try {
      const res = await fetch(`${API_URL}/api/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: input }),
      });

      if (res.ok) {
        const data = await res.json();
        const assistantMessage: Message = {
          role: 'assistant',
          content: data.response,
          timestamp: Date.now(),
          toolsUsed: data.toolsUsed,
        };
        setMessages(prev => [...prev, assistantMessage]);
        fetchMetrics();
      }
    } catch (error) {
      console.error('Failed to send message:', error);
    } finally {
      setLoading(false);
    }
  };

  const clearConversation = async () => {
    try {
      await fetch(`${API_URL}/api/clear`, { method: 'DELETE' });
      setMessages([]);
      fetchMetrics();
    } catch (error) {
      console.error('Failed to clear:', error);
    }
  };

  const manualCompress = async () => {
    try {
      const res = await fetch(`${API_URL}/api/compress`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reason: 'Manual trigger from UI' }),
      });
      if (res.ok) {
        fetchMetrics();
      }
    } catch (error) {
      console.error('Failed to compress:', error);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-violet-950/20 to-slate-950">
      {/* Header */}
      <header className="border-b border-slate-800/50 bg-slate-900/50 backdrop-blur-xl sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-violet-500 to-fuchsia-500 flex items-center justify-center">
              <Zap className="w-5 h-5 text-white" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-white">Context Compression</h1>
              <p className="text-xs text-slate-400">OrkaJS Showcase</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={manualCompress}
              className="px-4 py-2 rounded-lg bg-violet-600 hover:bg-violet-500 text-white text-sm font-medium transition-colors flex items-center gap-2"
            >
              <TrendingDown className="w-4 h-4" />
              Compress Now
            </button>
            <button
              onClick={clearConversation}
              className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-sm font-medium transition-colors flex items-center gap-2"
            >
              <Trash2 className="w-4 h-4" />
              Clear
            </button>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 py-6 flex gap-6">
        {/* Chat Panel */}
        <div className="flex-1 flex flex-col bg-slate-900/30 rounded-2xl border border-slate-800/50 overflow-hidden">
          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-4 space-y-4 min-h-[500px] max-h-[600px]">
            {messages.length === 0 && (
              <div className="text-center py-20">
                <div className="w-16 h-16 rounded-2xl bg-violet-500/10 flex items-center justify-center mx-auto mb-4">
                  <MessageSquare className="w-8 h-8 text-violet-400" />
                </div>
                <h3 className="text-lg font-semibold text-white mb-2">Start a Conversation</h3>
                <p className="text-slate-400 text-sm max-w-md mx-auto">
                  Chat with the agent and watch it autonomously decide when to compress context.
                  Try having a long conversation with multiple topics!
                </p>
              </div>
            )}

            {messages.map((msg, i) => (
              <div
                key={i}
                className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[80%] rounded-2xl px-4 py-3 ${
                    msg.role === 'user'
                      ? 'bg-violet-600 text-white'
                      : 'bg-slate-800 text-slate-200'
                  }`}
                >
                  <p className="whitespace-pre-wrap text-sm">{msg.content}</p>
                  {msg.toolsUsed && msg.toolsUsed.length > 0 && (
                    <div className="mt-2 pt-2 border-t border-slate-700/50">
                      <p className="text-xs text-slate-400">
                        Tools used: {msg.toolsUsed.join(', ')}
                      </p>
                    </div>
                  )}
                </div>
              </div>
            ))}

            {loading && (
              <div className="flex justify-start">
                <div className="bg-slate-800 rounded-2xl px-4 py-3">
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-2 bg-violet-400 rounded-full animate-bounce" />
                    <div className="w-2 h-2 bg-violet-400 rounded-full animate-bounce [animation-delay:0.1s]" />
                    <div className="w-2 h-2 bg-violet-400 rounded-full animate-bounce [animation-delay:0.2s]" />
                  </div>
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Input */}
          <div className="p-4 border-t border-slate-800/50">
            <div className="flex gap-3">
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && sendMessage()}
                placeholder="Type your message..."
                className="flex-1 bg-slate-800 border border-slate-700 rounded-xl px-4 py-3 text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-violet-500 focus:border-transparent"
              />
              <button
                onClick={sendMessage}
                disabled={loading || !input.trim()}
                className="px-6 py-3 rounded-xl bg-violet-600 hover:bg-violet-500 disabled:bg-slate-700 disabled:cursor-not-allowed text-white font-medium transition-colors flex items-center gap-2"
              >
                <Send className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Metrics Panel */}
        <div className="w-80 space-y-4">
          {/* Stats Cards */}
          <div className="grid grid-cols-2 gap-3">
            <div className="bg-slate-900/50 rounded-xl p-4 border border-slate-800/50">
              <p className="text-xs text-slate-400 mb-1">Messages</p>
              <p className="text-2xl font-bold text-white">{metrics?.messageCount || 0}</p>
            </div>
            <div className="bg-slate-900/50 rounded-xl p-4 border border-slate-800/50">
              <p className="text-xs text-slate-400 mb-1">Compressions</p>
              <p className="text-2xl font-bold text-violet-400">{metrics?.compressionCount || 0}</p>
            </div>
            <div className="bg-slate-900/50 rounded-xl p-4 border border-slate-800/50">
              <p className="text-xs text-slate-400 mb-1">Msgs Compressed</p>
              <p className="text-2xl font-bold text-emerald-400">{metrics?.totalMessagesCompressed || 0}</p>
            </div>
            <div className="bg-slate-900/50 rounded-xl p-4 border border-slate-800/50">
              <p className="text-xs text-slate-400 mb-1">Tokens Saved</p>
              <p className="text-2xl font-bold text-amber-400">~{metrics?.totalTokensSaved || 0}</p>
            </div>
          </div>

          {/* Current Summary */}
          {metrics?.currentSummary && (
            <div className="bg-gradient-to-br from-violet-900/30 to-fuchsia-900/30 rounded-xl p-4 border border-violet-500/20">
              <h3 className="text-sm font-semibold text-violet-300 mb-2 flex items-center gap-2">
                <Zap className="w-4 h-4" />
                Current Summary
              </h3>
              <p className="text-xs text-slate-300 leading-relaxed">{metrics.currentSummary}</p>
            </div>
          )}

          {/* Compression History */}
          <div className="bg-slate-900/50 rounded-xl border border-slate-800/50 overflow-hidden">
            <button
              onClick={() => setShowMetrics(!showMetrics)}
              className="w-full px-4 py-3 flex items-center justify-between text-left hover:bg-slate-800/30 transition-colors"
            >
              <span className="text-sm font-semibold text-white flex items-center gap-2">
                <Clock className="w-4 h-4 text-slate-400" />
                Compression History
              </span>
              <ChevronDown className={`w-4 h-4 text-slate-400 transition-transform ${showMetrics ? 'rotate-180' : ''}`} />
            </button>

            {showMetrics && (
              <div className="px-4 pb-4 space-y-3 max-h-64 overflow-y-auto">
                {(!metrics?.compressionHistory || metrics.compressionHistory.length === 0) ? (
                  <p className="text-xs text-slate-500 text-center py-4">No compressions yet</p>
                ) : (
                  metrics.compressionHistory.slice().reverse().map((event, i) => (
                    <div key={i} className="bg-slate-800/50 rounded-lg p-3">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-xs text-violet-400 font-medium">
                          {event.messagesCompressed} msgs / ~{event.tokensSaved} tokens
                        </span>
                        <span className="text-xs text-slate-500">
                          {new Date(event.timestamp).toLocaleTimeString()}
                        </span>
                      </div>
                      <p className="text-xs text-slate-400 line-clamp-2">{event.summary}</p>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
