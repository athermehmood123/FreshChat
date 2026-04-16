import { Router } from 'express';
import { AdminController } from '../controllers/admin.controller';
import { authMiddleware } from '../middleware/auth.middleware';
import { requireRole } from '../middleware/rbac.middleware';

const router = Router();
const controller = new AdminController();

router.use(authMiddleware);
router.use(requireRole('SUPER_ADMIN'));

/**
 * @swagger
 * /api/admin/dashboard/stats:
 *   get:
 *     tags: [Admin]
 *     summary: Get dashboard statistics
 *     security:
 *       - cookieAuth: []
 *     responses:
 *       200:
 *         description: Dashboard stats
 */
router.get('/dashboard/stats', (req, res) => controller.getDashboardStats(req, res));

/**
 * @swagger
 * /api/admin/workspaces:
 *   get:
 *     tags: [Admin]
 *     summary: Get all workspaces
 *     security:
 *       - cookieAuth: []
 *   post:
 *     tags: [Admin]
 *     summary: Create workspace
 *     security:
 *       - cookieAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [name]
 *             properties:
 *               name:
 *                 type: string
 *               description:
 *                 type: string
 */
router.get('/workspaces', (req, res) => controller.getWorkspaces(req, res));
router.post('/workspaces', (req, res) => controller.createWorkspace(req, res));

/**
 * @swagger
 * /api/admin/workspaces/{id}:
 *   get:
 *     tags: [Admin]
 *     summary: Get workspace by ID
 *     security:
 *       - cookieAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *   put:
 *     tags: [Admin]
 *     summary: Update workspace
 *     security:
 *       - cookieAuth: []
 *   delete:
 *     tags: [Admin]
 *     summary: Delete workspace
 *     security:
 *       - cookieAuth: []
 */
router.get('/workspaces/:id', (req, res) => controller.getWorkspace(req, res));
router.put('/workspaces/:id', (req, res) => controller.updateWorkspace(req, res));
router.delete('/workspaces/:id', (req, res) => controller.deleteWorkspace(req, res));

/**
 * @swagger
 * /api/admin/users:
 *   get:
 *     tags: [Admin]
 *     summary: Get all users
 *     security:
 *       - cookieAuth: []
 *   post:
 *     tags: [Admin]
 *     summary: Create user for workspace
 *     security:
 *       - cookieAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [username, password, workspaceId]
 *             properties:
 *               username:
 *                 type: string
 *               password:
 *                 type: string
 *               workspaceId:
 *                 type: string
 */
router.get('/users', (req, res) => controller.getUsers(req, res));
router.post('/users', (req, res) => controller.createUser(req, res));

/**
 * @swagger
 * /api/admin/users/{id}:
 *   put:
 *     tags: [Admin]
 *     summary: Update user
 *     security:
 *       - cookieAuth: []
 *   delete:
 *     tags: [Admin]
 *     summary: Delete user
 *     security:
 *       - cookieAuth: []
 */
router.put('/users/:id', (req, res) => controller.updateUser(req, res));
router.delete('/users/:id', (req, res) => controller.deleteUser(req, res));

export default router;
