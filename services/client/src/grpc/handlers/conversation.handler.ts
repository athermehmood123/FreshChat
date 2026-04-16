import * as grpc from '@grpc/grpc-js';
import { ConversationService } from '../../services/conversation.service';
import { logger } from '../../utils/logger';

const conversationService = new ConversationService();

function formatConversation(c: any) {
  return {
    id: c._id.toString(),
    workspaceId: c.workspaceId.toString(),
    integrationId: c.integrationId.toString(),
    platform: c.platform,
    contactId: c.contactId,
    contactName: c.contactName || 'Unknown',
    pageId: c.pageId,
    lastMessage: c.lastMessage || '',
    lastMessageAt: c.lastMessageAt?.toISOString() || '',
    unreadCount: c.unreadCount || 0,
    createdAt: c.createdAt?.toISOString() || '',
  };
}

function formatMessage(m: any) {
  return {
    id: m._id.toString(),
    conversationId: m.conversationId.toString(),
    workspaceId: m.workspaceId.toString(),
    senderId: m.senderId,
    senderName: m.senderName || 'Unknown',
    text: m.text,
    direction: m.direction,
    platform: m.platform,
    metaMessageId: m.metaMessageId || '',
    messageType: m.messageType || 'message',
    timestamp: m.timestamp?.toISOString() || '',
  };
}

export const conversationHandlers = {
  GetConversations: async (call: grpc.ServerUnaryCall<any, any>, callback: grpc.sendUnaryData<any>) => {
    try {
      const { workspaceId, platform, page, limit } = call.request;
      const result = await conversationService.getConversations(
        workspaceId,
        platform || undefined,
        page || 1,
        limit || 50
      );

      const data = result.data || {};
      callback(null, {
        success: result.success,
        message: result.message,
        conversations: (data.conversations || []).map(formatConversation),
        total: data.total || 0,
        page: data.page || 1,
        limit: data.limit || 50,
      });
    } catch (error) {
      logger.error('gRPC GetConversations error:', error);
      callback({ code: grpc.status.INTERNAL, message: 'Internal server error' });
    }
  },

  GetMessages: async (call: grpc.ServerUnaryCall<any, any>, callback: grpc.sendUnaryData<any>) => {
    try {
      const { conversationId, page, limit } = call.request;
      const result = await conversationService.getMessages(
        conversationId,
        page || 1,
        limit || 50
      );

      const data = result.data || {};
      callback(null, {
        success: result.success,
        message: result.message,
        messages: (data.messages || []).map(formatMessage),
        total: data.total || 0,
        page: data.page || 1,
        limit: data.limit || 50,
      });
    } catch (error) {
      logger.error('gRPC GetMessages error:', error);
      callback({ code: grpc.status.INTERNAL, message: 'Internal server error' });
    }
  },

  UpsertConversationAndMessage: async (call: grpc.ServerUnaryCall<any, any>, callback: grpc.sendUnaryData<any>) => {
    try {
      const result = await conversationService.upsertConversationAndMessage(call.request);

      callback(null, {
        success: result.success,
        message: result.message,
        conversation: result.data?.conversation ? formatConversation(result.data.conversation) : null,
        messageItem: result.data?.message ? formatMessage(result.data.message) : null,
      });
    } catch (error) {
      logger.error('gRPC UpsertConversationAndMessage error:', error);
      callback({ code: grpc.status.INTERNAL, message: 'Internal server error' });
    }
  },

  MarkConversationRead: async (call: grpc.ServerUnaryCall<any, any>, callback: grpc.sendUnaryData<any>) => {
    try {
      const { conversationId, workspaceId } = call.request;
      const result = await conversationService.markConversationRead(conversationId, workspaceId);
      callback(null, { success: result.success, message: result.message });
    } catch (error) {
      logger.error('gRPC MarkConversationRead error:', error);
      callback({ code: grpc.status.INTERNAL, message: 'Internal server error' });
    }
  },
};
