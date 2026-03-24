import express from 'express';
import cors from 'cors';
import { config, validateConfig } from './config/env.js';
import chatRoutes from './routes/chat.routes.js';
import metricsRoutes from './routes/metrics.routes.js';

const app = express();

app.use(cors());
app.use(express.json());

app.get('/api/health', (_, res) => {
  res.json({ status: 'ok', timestamp: Date.now() });
});

app.use('/api', chatRoutes);
app.use('/api', metricsRoutes);

function startServer() {
  try {
    validateConfig();
    
    app.listen(config.port, () => {
      console.log(`🗜️ Context Compression API running on http://localhost:${config.port}`);
      console.log(`📊 Health check: http://localhost:${config.port}/api/health`);
    });
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
}

startServer();
