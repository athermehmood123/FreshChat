import { Router } from 'express';
import { ConversationController } from '../controllers/conversation.controller';
import { authMiddleware } from '../middleware/auth.middleware';
import { requireRole } from '../middleware/rbac.middleware';

const router = Router();
const controller = new ConversationController();

router.use(authMiddleware);
router.use(requireRole('USER'));

router.get('/', (req, res) => controller.getConversations(req, res));
router.get('/:conversationId/messages', (req, res) => controller.getMessages(req, res));
router.post('/:conversationId/read', (req, res) => controller.markConversationRead(req, res));

export default router;
