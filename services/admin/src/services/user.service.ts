import { User, IUser, UserRole } from '../models/user.model';
import { Workspace } from '../models/workspace.model';
import { createUserSchema, updateUserSchema } from '../validators/user.validator';
import { logger } from '../utils/logger';
import bcrypt from 'bcryptjs';

interface ServiceResult<T = any> {
  success: boolean;
  message: string;
  data?: T;
}

export class UserService {
  async createUser(username: string, password: string, workspaceIds: string[]): Promise<ServiceResult<IUser>> {
    const uniqueIds = [...new Set(workspaceIds.map((id) => id.trim()).filter(Boolean))];
    const validation = createUserSchema.safeParse({ username, password, workspaceIds: uniqueIds });
    if (!validation.success) {
      return { success: false, message: validation.error.errors[0].message };
    }

    const workspaces = await Workspace.find({
      _id: { $in: validation.data.workspaceIds },
      isActive: true,
    });
    if (workspaces.length !== validation.data.workspaceIds.length) {
      return { success: false, message: 'One or more workspaces not found' };
    }

    const existing = await User.findOne({ username: validation.data.username });
    if (existing) {
      return { success: false, message: 'Username already exists' };
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    const user = await User.create({
      username: validation.data.username,
      password: hashedPassword,
      role: UserRole.USER,
      workspaceIds: validation.data.workspaceIds,
    });

    logger.info(`User ${username} created with ${validation.data.workspaceIds.length} workspace(s)`);
    return { success: true, message: 'User created', data: user };
  }

  async getAll(): Promise<ServiceResult<IUser[]>> {
    const users = await User.find({ role: UserRole.USER })
      .select('-password')
      .populate('workspaceIds', 'name')
      .sort({ createdAt: -1 });
    return { success: true, message: 'OK', data: users };
  }

  async update(
    id: string,
    username?: string,
    password?: string,
    workspaceIds?: string[]
  ): Promise<ServiceResult<IUser>> {
    const wsIds =
      workspaceIds && workspaceIds.length > 0
        ? [...new Set(workspaceIds.map((x) => x.trim()).filter(Boolean))]
        : undefined;

    const validation = updateUserSchema.safeParse({
      id,
      username: username?.trim() || undefined,
      password: password?.trim() || undefined,
      workspaceIds: wsIds,
    });
    if (!validation.success) {
      return { success: false, message: validation.error.errors[0].message };
    }

    const user = await User.findOne({ _id: id, role: UserRole.USER });
    if (!user) {
      return { success: false, message: 'User not found' };
    }

    const updates: Record<string, unknown> = {};

    if (validation.data.username && validation.data.username !== user.username) {
      const taken = await User.findOne({ username: validation.data.username });
      if (taken) {
        return { success: false, message: 'Username already exists' };
      }
      updates.username = validation.data.username;
    }

    if (validation.data.password) {
      updates.password = await bcrypt.hash(validation.data.password, 12);
    }

    if (validation.data.workspaceIds && validation.data.workspaceIds.length > 0) {
      const wss = await Workspace.find({
        _id: { $in: validation.data.workspaceIds },
        isActive: true,
      });
      if (wss.length !== validation.data.workspaceIds.length) {
        return { success: false, message: 'One or more workspaces not found' };
      }
      updates.workspaceIds = validation.data.workspaceIds;
    }

    if (Object.keys(updates).length === 0) {
      const unchanged = await User.findById(id).select('-password');
      return { success: true, message: 'No changes', data: unchanged! };
    }

    const updated = await User.findByIdAndUpdate(id, { $set: updates }, { new: true }).select(
      '-password'
    );
    if (!updated) {
      return { success: false, message: 'User not found' };
    }

    logger.info(`User updated: ${updated.username}`);
    return { success: true, message: 'User updated', data: updated };
  }

  async delete(id: string): Promise<ServiceResult> {
    const user = await User.findOneAndUpdate(
      { _id: id, role: UserRole.USER },
      { isActive: false },
      { new: true }
    );
    if (!user) {
      return { success: false, message: 'User not found' };
    }

    logger.info(`User soft-deleted: ${user.username}`);
    return { success: true, message: 'User deleted' };
  }

  async getStats(): Promise<{
    totalWorkspaces: number;
    totalUsers: number;
    activeWorkspaces: number;
    activeUsers: number;
  }> {
    const [totalWorkspaces, totalUsers, activeWorkspaces, activeUsers] = await Promise.all([
      Workspace.countDocuments(),
      User.countDocuments({ role: UserRole.USER }),
      Workspace.countDocuments({ isActive: true }),
      User.countDocuments({ role: UserRole.USER, isActive: true }),
    ]);

    return { totalWorkspaces, totalUsers, activeWorkspaces, activeUsers };
  }
}
