import { Workspace } from '../models/workspace.model';
import { User } from '../models/user.model';
import { logger } from '../utils/logger';

interface ServiceResult<T = any> {
  success: boolean;
  message: string;
  data?: T;
}

export class ClientWorkspaceService {
  async getWorkspace(workspaceId: string, userId: string): Promise<ServiceResult> {
    const user = await User.findById(userId);
    if (!user) {
      return { success: false, message: 'User not found' };
    }

    const hasAccess = user.workspaceIds.some((id) => id.toString() === workspaceId);
    if (!hasAccess) {
      return { success: false, message: 'Access denied to this workspace' };
    }

    const workspace = await Workspace.findById(workspaceId);
    if (!workspace || !workspace.isActive) {
      return { success: false, message: 'Workspace not found or inactive' };
    }

    return { success: true, message: 'OK', data: workspace };
  }

  async getWorkspaceData(workspaceId: string, userId: string): Promise<ServiceResult> {
    const user = await User.findById(userId);
    if (!user) {
      return { success: false, message: 'User not found' };
    }

    const hasAccess = user.workspaceIds.some((id) => id.toString() === workspaceId);
    if (!hasAccess) {
      return { success: false, message: 'Access denied to this workspace' };
    }

    const workspace = await Workspace.findById(workspaceId);
    if (!workspace || !workspace.isActive) {
      return { success: false, message: 'Workspace not found or inactive' };
    }

    const totalMembers = await User.countDocuments({
      workspaceIds: workspaceId,
      isActive: true,
    });

    logger.info(`Workspace data retrieved for ${workspace.name} by user ${userId}`);

    return {
      success: true,
      message: 'OK',
      data: { workspace, totalMembers },
    };
  }

  async getMyWorkspaces(userId: string): Promise<ServiceResult<{ id: string; name: string; description: string }[]>> {
    const user = await User.findById(userId);
    if (!user) {
      return { success: false, message: 'User not found', data: [] };
    }

    const ids = user.workspaceIds || [];
    if (ids.length === 0) {
      return { success: true, message: 'OK', data: [] };
    }

    const workspaces = await Workspace.find({
      _id: { $in: ids },
      isActive: true,
    }).sort({ name: 1 });

    const data = workspaces.map((w) => ({
      id: w._id.toString(),
      name: w.name,
      description: w.description || '',
    }));

    return { success: true, message: 'OK', data };
  }
}
