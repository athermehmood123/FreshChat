import { Response } from 'express';
import { adminGrpcClient } from '../grpc/clients/admin.client';
import { AuthenticatedRequest } from '../middleware/auth.middleware';
import { logger } from '../utils/logger';

export class AdminController {
  async getDashboardStats(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const result = await adminGrpcClient.getDashboardStats({});
      res.json(result);
    } catch (error) {
      logger.error('GetDashboardStats error:', error);
      res.status(500).json({ success: false, message: 'Failed to fetch stats' });
    }
  }

  async createWorkspace(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { name, description } = req.body;
      const result = await adminGrpcClient.createWorkspace({
        name,
        description: description || '',
        createdBy: req.user!.id,
      });

      if (!result.success) {
        res.status(400).json(result);
        return;
      }

      res.status(201).json(result);
    } catch (error) {
      logger.error('CreateWorkspace error:', error);
      res.status(500).json({ success: false, message: 'Failed to create workspace' });
    }
  }

  async getWorkspaces(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const result = await adminGrpcClient.getWorkspaces({});
      res.json(result);
    } catch (error) {
      logger.error('GetWorkspaces error:', error);
      res.status(500).json({ success: false, message: 'Failed to fetch workspaces' });
    }
  }

  async getWorkspace(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const result = await adminGrpcClient.getWorkspace({ id: req.params.id });
      if (!result.success) {
        res.status(404).json(result);
        return;
      }
      res.json(result);
    } catch (error) {
      logger.error('GetWorkspace error:', error);
      res.status(500).json({ success: false, message: 'Failed to fetch workspace' });
    }
  }

  async updateWorkspace(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { name, description } = req.body;
      const result = await adminGrpcClient.updateWorkspace({
        id: req.params.id,
        name: typeof name === 'string' ? name : '',
        description: typeof description === 'string' ? description : '',
      });

      if (!result.success) {
        res.status(400).json(result);
        return;
      }

      res.json(result);
    } catch (error) {
      logger.error('UpdateWorkspace error:', error);
      res.status(500).json({ success: false, message: 'Failed to update workspace' });
    }
  }

  async deleteWorkspace(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const result = await adminGrpcClient.deleteWorkspace({ id: req.params.id });
      if (!result.success) {
        res.status(404).json(result);
        return;
      }
      res.json(result);
    } catch (error) {
      logger.error('DeleteWorkspace error:', error);
      res.status(500).json({ success: false, message: 'Failed to delete workspace' });
    }
  }

  async createUser(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { username, password, workspaceIds } = req.body;
      const ids = Array.isArray(workspaceIds) ? workspaceIds : [];
      const result = await adminGrpcClient.createUser({ username, password, workspaceIds: ids });

      if (!result.success) {
        res.status(400).json(result);
        return;
      }

      res.status(201).json(result);
    } catch (error) {
      logger.error('CreateUser error:', error);
      res.status(500).json({ success: false, message: 'Failed to create user' });
    }
  }

  async updateUser(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { username, password, workspaceIds } = req.body;
      const ids = Array.isArray(workspaceIds) ? workspaceIds : [];
      const result = await adminGrpcClient.updateUser({
        id: req.params.id,
        username: typeof username === 'string' ? username : '',
        password: typeof password === 'string' ? password : '',
        workspaceIds: ids,
      });

      if (!result.success) {
        res.status(400).json(result);
        return;
      }

      res.json(result);
    } catch (error) {
      logger.error('UpdateUser error:', error);
      res.status(500).json({ success: false, message: 'Failed to update user' });
    }
  }

  async getUsers(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const result = await adminGrpcClient.getUsers({});
      res.json(result);
    } catch (error) {
      logger.error('GetUsers error:', error);
      res.status(500).json({ success: false, message: 'Failed to fetch users' });
    }
  }

  async deleteUser(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const result = await adminGrpcClient.deleteUser({ id: req.params.id });
      if (!result.success) {
        res.status(404).json(result);
        return;
      }
      res.json(result);
    } catch (error) {
      logger.error('DeleteUser error:', error);
      res.status(500).json({ success: false, message: 'Failed to delete user' });
    }
  }
}
