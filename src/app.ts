import express from 'express';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import helmet from 'helmet';
import swaggerUi from 'swagger-ui-express';
import { isAllowedCorsOrigin } from './config/cors.js';
import { env } from './config/env.js';
import { apiRouter } from './routes/index.js';
import { errorHandler, notFoundHandler } from './shared/errors/errorHandler.js';
import { csrfProtection } from './shared/middleware/csrf.middleware.js';
import { apiAccessTokenGuard } from './shared/middleware/apiAccessToken.middleware.js';
import { swaggerSpec } from './swagger/swagger.js';

export function createApp(): express.Application {
  const app = express();

  if (env.TRUST_PROXY !== undefined) {
    app.set('trust proxy', env.TRUST_PROXY);
  }

  app.use(helmet());
  app.use(
    cors({
      origin: (origin, callback) => {
        if (isAllowedCorsOrigin(origin)) {
          callback(null, origin ?? true);
          return;
        }
        callback(null, false);
      },
      credentials: true,
      methods: ['GET', 'HEAD', 'PUT', 'PATCH', 'POST', 'DELETE', 'OPTIONS'],
      allowedHeaders: [
        'Content-Type',
        'Authorization',
        'X-CSRF-Token',
        'x-csrf-token',
      ],
    })
  );

  app.use(express.json({ limit: '1mb' }));
  app.use(cookieParser());
  app.use(csrfProtection);
  app.use(apiAccessTokenGuard);
  app.get('/api-docs/openapi.json', (_req, res) => {
    res.json(swaggerSpec);
  });
  app.use(apiRouter);
  app.use(
    '/api-docs',
    swaggerUi.serve,
    swaggerUi.setup(swaggerSpec, {
      customSiteTitle: 'Hakimi Industries API',
      swaggerOptions: {
        persistAuthorization: false,
        withCredentials: false,
        displayRequestDuration: true,
        tryItOutEnabled: true,
      },
    })
  );
  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}