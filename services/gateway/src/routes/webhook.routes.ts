import { Router } from 'express';
import { WebhookController } from '../controllers/webhook.controller';

const router = Router();
const controller = new WebhookController();

router.get('/meta', (req, res) => controller.verify(req, res));
router.post('/meta', (req, res) => controller.handleWebhook(req, res));

export default router;
