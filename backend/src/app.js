const express = require('express');
const cors = require('cors');
const { parseUserRole } = require('./middleware/role');
const requirementsRouter = require('./routes/requirements');
const { seedDatabase } = require('./services/seedService');

function createApp() {
  const app = express();

  const corsOrigin = process.env.CORS_ORIGIN || '*';
  app.use(
    cors({
      origin: corsOrigin === '*' ? true : corsOrigin.split(',').map((o) => o.trim()),
      allowedHeaders: ['Content-Type', 'x-user-role'],
    })
  );

  app.use(express.json());
  app.use(parseUserRole);

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', service: 'gopratle-backend' });
  });

  app.use('/api/requirements', requirementsRouter);

  app.post('/api/seed', async (_req, res, next) => {
    try {
      const requirements = await seedDatabase();
      res.json({
        message: 'Demo data reset and seeded successfully.',
        requirements,
      });
    } catch (err) {
      next(err);
    }
  });

  app.use((err, _req, res, _next) => {
    console.error('[API Error]', err);
    res.status(err.statusCode || 500).json({
      error: 'INTERNAL_SERVER_ERROR',
      message: err.message || 'An unexpected server error occurred.',
    });
  });

  return app;
}

module.exports = { createApp };
