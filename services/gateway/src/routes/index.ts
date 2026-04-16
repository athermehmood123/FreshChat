import { Router } from 'express';
import authRoutes from './auth.routes';
import adminRoutes from './admin.routes';
import clientRoutes from './client.routes';
import integrationRoutes from './integration.routes';
import conversationRoutes from './conversation.routes';
import webhookRoutes from './webhook.routes';

const router = Router();

router.use('/auth', authRoutes);
router.use('/admin', adminRoutes);
router.use('/webhooks', webhookRoutes);

router.use('/client/integrations', integrationRoutes);
router.use('/client/conversations', conversationRoutes);
router.use('/client', clientRoutes);

export default router;
