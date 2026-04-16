import { Integration } from '../models/integration.model';
import { logger } from '../utils/logger';

interface ServiceResult<T = any> {
  success: boolean;
  message: string;
  data?: T;
}

export class IntegrationService {
  async create(params: {
    workspaceId: string;
    platform: string;
    pageId: string;
    pageName: string;
    pageAccessToken: string;
    profileId: string;
    profileName: string;
  }): Promise<ServiceResult> {
    const existing = await Integration.findOne({
      workspaceId: params.workspaceId,
      platform: params.platform,
      pageId: params.pageId,
    });

    if (existing) {
      existing.pageAccessToken = params.pageAccessToken;
      existing.pageName = params.pageName;
      existing.profileName = params.profileName;
      existing.isActive = true;
      await existing.save();
      logger.info(`Integration updated: ${params.platform}/${params.pageId}`);
      return { success: true, message: 'Integration updated', data: existing };
    }

    const integration = await Integration.create(params);
    logger.info(`Integration created: ${params.platform}/${params.pageId}`);
    return { success: true, message: 'Integration created', data: integration };
  }

  async getByWorkspace(workspaceId: string): Promise<ServiceResult> {
    const integrations = await Integration.find({ workspaceId, isActive: true })
      .sort({ connectedAt: -1 });
    return { success: true, message: 'OK', data: integrations };
  }

  async delete(integrationId: string, workspaceId: string): Promise<ServiceResult> {
    const integration = await Integration.findOneAndUpdate(
      { _id: integrationId, workspaceId },
      { isActive: false },
      { new: true }
    );

    if (!integration) {
      return { success: false, message: 'Integration not found' };
    }

    logger.info(`Integration deactivated: ${integrationId}`);
    return { success: true, message: 'Integration disconnected' };
  }

  async getByPageId(pageId: string): Promise<ServiceResult> {
    const integration = await Integration.findOne({ pageId, isActive: true });
    if (!integration) {
      return { success: false, message: 'Integration not found' };
    }
    return { success: true, message: 'OK', data: integration };
  }
}
