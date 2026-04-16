import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import swaggerUi from 'swagger-ui-express';
import routes from './routes';
import { requestLogger } from './middleware/logger.middleware';
import { errorMiddleware } from './middleware/error.middleware';
import { generalLimiter } from './middleware/rateLimiter.middleware';
import { swaggerSpec } from './config/swagger.config';

const app = express();

app.use(helmet());
app.use(cors({
  origin: ['http://localhost:3000'],
  credentials: true,
}));
app.use(cookieParser());

app.use(
  express.json({
    verify: (req: any, _res, buf) => {
      req.rawBody = buf;
    },
  })
);
app.use(express.urlencoded({ extended: true }));
app.use(requestLogger);
app.use(generalLimiter);

app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', service: 'gateway', timestamp: new Date().toISOString() });
});

app.get('/api/webhook-test', (_req, res) => {
  res.json({ status: 'ok', message: 'Webhook test endpoint reachable' });
});

app.use('/api', routes);

app.use(errorMiddleware);

export default app;
