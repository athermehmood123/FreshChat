import { Workspace, IWorkspace } from '../models/workspace.model';
import { createWorkspaceSchema } from '../validators/workspace.validator';
import { logger } from '../utils/logger';

interface ServiceResult<T = any> {
  success: boolean;
  message: string;
  data?: T;
}

export class WorkspaceService {
  async create(name: string, description: string, createdBy: string): Promise<ServiceResult<IWorkspace>> {
    const validation = createWorkspaceSchema.safeParse({ name, description, createdBy });
    if (!validation.success) {
      return { success: false, message: validation.error.errors[0].message };
    }

    const existing = await Workspace.findOne({ name: validation.data.name });
    if (existing) {
      return { success: false, message: 'Workspace name already exists' };
    }

    const workspace = await Workspace.create({
      name: validation.data.name,
      description: validation.data.description,
      createdBy: validation.data.createdBy,
    });

    logger.info(`Workspace created: ${workspace.name}`);
    return { success: true, message: 'Workspace created', data: workspace };
  }

  async getAll(): Promise<ServiceResult<IWorkspace[]>> {
    const workspaces = await Workspace.find().sort({ createdAt: -1 });
    return { success: true, message: 'OK', data: workspaces };
  }

  async getById(id: string): Promise<ServiceResult<IWorkspace>> {
    const workspace = await Workspace.findById(id);
    if (!workspace) {
      return { success: false, message: 'Workspace not found' };
    }
    return { success: true, message: 'OK', data: workspace };
  }

  async update(id: string, name: string, description: string): Promise<ServiceResult<IWorkspace>> {
    const trimmedName = (name || '').trim();
    if (trimmedName.length < 2) {
      return { success: false, message: 'Workspace name must be at least 2 characters' };
    }

    const nameTaken = await Workspace.findOne({
      name: trimmedName,
      _id: { $ne: id },
    });
    if (nameTaken) {
      return { success: false, message: 'Workspace name already exists' };
    }

    const workspace = await Workspace.findByIdAndUpdate(
      id,
      { name: trimmedName, description: description ?? '' },
      { new: true }
    );
    if (!workspace) {
      return { success: false, message: 'Workspace not found' };
    }

    logger.info(`Workspace updated: ${workspace.name}`);
    return { success: true, message: 'Workspace updated', data: workspace };
  }

  async delete(id: string): Promise<ServiceResult> {
    const workspace = await Workspace.findByIdAndUpdate(id, { isActive: false }, { new: true });
    if (!workspace) {
      return { success: false, message: 'Workspace not found' };
    }

    logger.info(`Workspace soft-deleted: ${workspace.name}`);
    return { success: true, message: 'Workspace deleted' };
  }
}
