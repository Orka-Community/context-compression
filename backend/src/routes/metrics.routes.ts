import { Router } from 'express';
import { memoryService } from '../services/memory.service.js';
import type { MetricsResponse, CompressRequest, HistoryResponse } from '../types/index.js';

const router = Router();

router.get('/metrics', (_, res) => {
  const metrics: MetricsResponse = memoryService.getMetrics();
  res.json(metrics);
});

router.post('/compress', async (req, res) => {
  try {
    const { reason } = req.body as CompressRequest;
    const result = await memoryService.compress();

    if (result.success && reason) {
      const history = memoryService.getMetrics().compressionHistory;
      const lastEvent = history[history.length - 1];
      if (lastEvent) {
        lastEvent.reason = reason;
      }
    }

    res.json(result);
  } catch (error) {
    console.error('Compression error:', error);
    res.status(500).json({ error: 'Failed to compress' });
  }
});

router.delete('/clear', (_, res) => {
  memoryService.clear();
  res.json({ success: true, message: 'Conversation cleared' });
});

router.get('/history', (_, res) => {
  const response: HistoryResponse = {
    messages: memoryService.getHistory(),
    recentMessages: memoryService.getRecentMessages(),
    summary: memoryService.getSummary(),
    stats: memoryService.getSummaryStats(),
  };
  res.json(response);
});

export default router;
