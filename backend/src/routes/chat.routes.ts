import { Router } from 'express';
import { agentService } from '../services/agent.service.js';
import { memoryService } from '../services/memory.service.js';
import type { ChatRequest, ChatResponse } from '../types/index.js';

const router = Router();

router.post('/chat', async (req, res) => {
  try {
    const { message } = req.body as ChatRequest;

    if (!message) {
      return res.status(400).json({ error: 'Message is required' });
    }

    await memoryService.addMessage('user', message);

    const result = await agentService.run(message);

    await memoryService.addMessage('assistant', result.output);

    const response: ChatResponse = {
      response: result.output,
      steps: result.steps,
      toolsUsed: result.toolsUsed,
      messageCount: memoryService.getMessageCount(),
      hasSummary: !!memoryService.getSummary(),
    };

    res.json(response);
  } catch (error) {
    console.error('Chat error:', error);
    res.status(500).json({ error: 'Failed to process message' });
  }
});

export default router;
