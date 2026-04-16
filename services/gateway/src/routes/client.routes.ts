import { Router } from 'express';
import { ClientController } from '../controllers/client.controller';
import { authMiddleware } from '../middleware/auth.middleware';
import { requireRole } from '../middleware/rbac.middleware';

const router = Router();
const controller = new ClientController();

router.use(authMiddleware);
router.use(requireRole('USER'));

router.get('/workspaces', (req, res) => controller.getMyWorkspaces(req, res));
router.post('/workspace/select', (req, res) => controller.selectWorkspace(req, res));

/**
 * Static paths before /workspace/:workspaceId so "data" is not captured as an id.
 */
router.get('/workspace/data', (req, res) => controller.getWorkspaceData(req, res));

/**
 * @swagger
 * /api/client/workspace:
 *   get:
 *     tags: [Client]
 *     summary: Get current workspace (from selection cookie or single assignment)
 */
router.get('/workspace', (req, res) => controller.getWorkspace(req, res));

/**
 * @swagger
 * /api/client/workspace/{workspaceId}:
 *   get:
 *     tags: [Client]
 *     summary: Get a specific workspace by ID (must be assigned to user)
 */
router.get('/workspace/:workspaceId', (req, res) => controller.getWorkspace(req, res));

export default router;
