import { Conversation } from '../models/conversation.model';
import { Message } from '../models/message.model';
import { logger } from '../utils/logger';

interface ServiceResult<T = any> {
  success: boolean;
  message: string;
  data?: T;
}

export class ConversationService {
  async getConversations(
    workspaceId: string,
    platform?: string,
    page = 1,
    limit = 50
  ): Promise<ServiceResult> {
    const filter: any = { workspaceId };
    if (platform) filter.platform = platform;

    const skip = (page - 1) * limit;
    const [conversations, total] = await Promise.all([
      Conversation.find(filter)
        .sort({ lastMessageAt: -1 })
        .skip(skip)
        .limit(limit),
      Conversation.countDocuments(filter),
    ]);

    return {
      success: true,
      message: 'OK',
      data: { conversations, total, page, limit },
    };
  }

  async getMessages(
    conversationId: string,
    page = 1,
    limit = 50
  ): Promise<ServiceResult> {
    const skip = (page - 1) * limit;
    const [messages, total] = await Promise.all([
      Message.find({ conversationId })
        .sort({ timestamp: -1 })
        .skip(skip)
        .limit(limit),
      Message.countDocuments({ conversationId }),
    ]);

    return {
      success: true,
      message: 'OK',
      data: { messages: messages.reverse(), total, page, limit },
    };
  }

  async upsertConversationAndMessage(params: {
    workspaceId: string;
    integrationId: string;
    platform: string;
    contactId: string;
    contactName: string;
    pageId: string;
    senderId: string;
    senderName: string;
    text: string;
    direction: string;
    metaMessageId: string;
    messageType: string;
    timestamp: string;
  }): Promise<ServiceResult> {
    const existingMessage = await Message.findOne({ metaMessageId: params.metaMessageId });
    if (existingMessage) {
      logger.info(`Duplicate message ignored: ${params.metaMessageId}`);
      return { success: true, message: 'Duplicate message' };
    }

    const conversation = await Conversation.findOneAndUpdate(
      {
        workspaceId: params.workspaceId,
        platform: params.platform,
        contactId: params.contactId,
        pageId: params.pageId,
      },
      {
        $set: {
          integrationId: params.integrationId,
          contactName: params.contactName,
          lastMessage: params.text,
          lastMessageAt: new Date(params.timestamp),
        },
        $inc: { unreadCount: params.direction === 'inbound' ? 1 : 0 },
        $setOnInsert: {
          workspaceId: params.workspaceId,
          platform: params.platform,
          contactId: params.contactId,
          pageId: params.pageId,
        },
      },
      { upsert: true, new: true }
    );

    const message = await Message.create({
      conversationId: conversation._id,
      workspaceId: params.workspaceId,
      senderId: params.senderId,
      senderName: params.senderName,
      text: params.text,
      direction: params.direction,
      platform: params.platform,
      metaMessageId: params.metaMessageId,
      messageType: params.messageType,
      timestamp: new Date(params.timestamp),
    });

    logger.info(`Message saved: ${message._id} in conversation ${conversation._id}`);

    return {
      success: true,
      message: 'OK',
      data: { conversation, message },
    };
  }

  async markConversationRead(conversationId: string, workspaceId: string): Promise<ServiceResult> {
    const conversation = await Conversation.findOneAndUpdate(
      { _id: conversationId, workspaceId },
      { $set: { unreadCount: 0 } },
      { new: true }
    );

    if (!conversation) {
      return { success: false, message: 'Conversation not found' };
    }

    return { success: true, message: 'Marked as read' };
  }
}
