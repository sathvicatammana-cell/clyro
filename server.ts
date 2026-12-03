import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { apiRouter } from './server/routes.js';
import { getDb } from './server/db.js';

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());
  app.use('/data', express.static(path.join(process.cwd(), 'data')));

  // Initialize Database schemas
  try {
    await getDb();
    console.log('[CLYRO] SQLite Database initialized.');
  } catch (err) {
    console.error('[CLYRO] DB Init error:', err);
  }

  // Health check
  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', app: 'CLYRO', tagline: 'Cloud Cost. Smarter Decisions.' });
  });

  // Mount API endpoints
  app.use('/api', apiRouter);

  // Vite middleware for dev / static for prod
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`[CLYRO] Server listening on http://localhost:${PORT}`);
  });
}

startServer();
