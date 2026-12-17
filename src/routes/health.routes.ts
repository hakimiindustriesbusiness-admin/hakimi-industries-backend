import { Router } from 'express';
import mongoose from 'mongoose';
import { sendSuccess } from '../shared/response/response.js';

const router = Router();

router.get('/health', (_req, res) => {
  const dbReady = mongoose.connection.readyState === 1;
  sendSuccess(res, 200, dbReady ? 'OK' : 'Degraded', {
    status: dbReady ? 'ok' : 'degraded',
    database: dbReady ? 'connected' : 'disconnected',
  });
});

export const healthRoutes = router;