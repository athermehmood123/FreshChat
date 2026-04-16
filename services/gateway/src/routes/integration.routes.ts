import { Router } from 'express';
import { IntegrationController } from '../controllers/integration.controller';
import { authMiddleware } from '../middleware/auth.middleware';
import { requireRole } from '../middleware/rbac.middleware';

const router = Router();
const controller = new IntegrationController();

router.use(authMiddleware);
router.use(requireRole('USER'));

router.get('/meta/auth-url', (req, res) => controller.getAuthUrl(req, res));
router.get('/meta/callback', (req, res) => controller.handleCallback(req, res));
router.get('/', (req, res) => controller.getIntegrations(req, res));
router.delete('/:id', (req, res) => controller.deleteIntegration(req, res));

export default router;
