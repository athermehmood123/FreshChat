import { Request, Response } from 'express';
import crypto from 'crypto';
import { clientGrpcClient } from '../grpc/clients/client.client';
import { config } from '../config';
import { logger } from '../utils/logger';
import { getIO } from '../socket';

function verifySignature(req: Request): boolean {
  const signature = req.headers['x-hub-signature-256'] as string;
  if (!signature || !config.meta.appSecret) return false;

  const rawBody = (req as any).rawBody as Buffer | undefined;
  if (!rawBody) return false;

  const expectedHash = crypto
    .createHmac('sha256', config.meta.appSecret)
    .update(rawBody)
    .digest('hex');

  return signature === `sha256=${expectedHash}`;
}

async function processMessengerEntry(entry: any): Promise<void> {
  const pageId = entry.id;

  const integrationResult = await clientGrpcClient.getIntegrationByPageId({ pageId });
  if (!integrationResult.success || !integrationResult.integration) {
    logger.warn(`No integration found for page ${pageId}`);
    return;
  }

  const integration = integrationResult.integration;

  if (entry.messaging) {
    for (const event of entry.messaging) {
      if (!event.message?.text) continue;

      const senderId = event.sender.id;
      const isFromPage = senderId === pageId;

      const result = await clientGrpcClient.upsertConversationAndMessage({
        workspaceId: integration.workspaceId,
        integrationId: integration.id,
        platform: 'facebook',
        contactId: isFromPage ? event.recipient.id : senderId,
        contactName: '',
        pageId,
        senderId,
        senderName: '',
        text: event.message.text,
        direction: isFromPage ? 'outbound' : 'inbound',
        metaMessageId: event.message.mid || `fb_${Date.now()}_${senderId}`,
        messageType: 'message',
        timestamp: new Date(event.timestamp).toISOString(),
      });

      if (result.success && result.conversation && result.messageItem) {
        emitToWorkspace(integration.workspaceId, result.conversation, result.messageItem);
      }
    }
  }

  if (entry.changes) {
    for (const change of entry.changes) {
      if (change.field !== 'feed' || !change.value) continue;
      const val = change.value;
      if (val.item !== 'comment' || !val.message) continue;

      const senderId = val.from?.id || 'unknown';
      const isFromPage = senderId === pageId;

      const result = await clientGrpcClient.upsertConversationAndMessage({
        workspaceId: integration.workspaceId,
        integrationId: integration.id,
        platform: 'facebook',
        contactId: isFromPage ? (val.post_id || pageId) : senderId,
        contactName: val.from?.name || '',
        pageId,
        senderId,
        senderName: val.from?.name || '',
        text: val.message,
        direction: isFromPage ? 'outbound' : 'inbound',
        metaMessageId: val.comment_id || `fb_comment_${Date.now()}`,
        messageType: 'comment',
        timestamp: new Date((val.created_time || Date.now() / 1000) * 1000).toISOString(),
      });

      if (result.success && result.conversation && result.messageItem) {
        emitToWorkspace(integration.workspaceId, result.conversation, result.messageItem);
      }
    }
  }
}

async function processInstagramEntry(entry: any): Promise<void> {
  const igAccountId = entry.id;

  const integrationResult = await clientGrpcClient.getIntegrationByPageId({ pageId: igAccountId });
  if (!integrationResult.success || !integrationResult.integration) {
    logger.warn(`No integration found for IG account ${igAccountId}`);
    return;
  }

  const integration = integrationResult.integration;

  if (entry.messaging) {
    for (const event of entry.messaging) {
      if (!event.message?.text) continue;

      const senderId = event.sender.id;
      const isFromPage = senderId === igAccountId;

      const result = await clientGrpcClient.upsertConversationAndMessage({
        workspaceId: integration.workspaceId,
        integrationId: integration.id,
        platform: 'instagram',
        contactId: isFromPage ? event.recipient.id : senderId,
        contactName: '',
        pageId: igAccountId,
        senderId,
        senderName: '',
        text: event.message.text,
        direction: isFromPage ? 'outbound' : 'inbound',
        metaMessageId: event.message.mid || `ig_${Date.now()}_${senderId}`,
        messageType: 'message',
        timestamp: new Date(event.timestamp).toISOString(),
      });

      if (result.success && result.conversation && result.messageItem) {
        emitToWorkspace(integration.workspaceId, result.conversation, result.messageItem);
      }
    }
  }

  if (entry.changes) {
    for (const change of entry.changes) {
      if (change.field !== 'comments' || !change.value) continue;
      const val = change.value;

      const senderId = val.from?.id || 'unknown';
      const isFromPage = senderId === igAccountId;

      const result = await clientGrpcClient.upsertConversationAndMessage({
        workspaceId: integration.workspaceId,
        integrationId: integration.id,
        platform: 'instagram',
        contactId: isFromPage ? (val.media?.id || igAccountId) : senderId,
        contactName: val.from?.username || '',
        pageId: igAccountId,
        senderId,
        senderName: val.from?.username || '',
        text: val.text || '',
        direction: isFromPage ? 'outbound' : 'inbound',
        metaMessageId: val.id || `ig_comment_${Date.now()}`,
        messageType: 'comment',
        timestamp: new Date(val.timestamp || Date.now()).toISOString(),
      });

      if (result.success && result.conversation && result.messageItem) {
        emitToWorkspace(integration.workspaceId, result.conversation, result.messageItem);
      }
    }
  }
}

function emitToWorkspace(workspaceId: string, conversation: any, message: any): void {
  try {
    const io = getIO();
    io.to(`workspace:${workspaceId}`).emit('new_message', {
      conversation,
      message,
    });
    io.to(`workspace:${workspaceId}`).emit('conversation_updated', {
      conversation,
    });
    logger.info(`Socket event emitted to workspace:${workspaceId}`);
  } catch (error) {
    logger.error('Socket emit error:', error);
  }
}

export class WebhookController {
  verify(req: Request, res: Response): void {
    const mode = req.query['hub.mode'];
    const token = req.query['hub.verify_token'];
    const challenge = req.query['hub.challenge'];

    if (mode === 'subscribe' && token === config.meta.webhookVerifyToken) {
      logger.info('Webhook verified successfully');
      res.status(200).send(challenge);
    } else {
      logger.warn('Webhook verification failed');
      res.status(403).send('Forbidden');
    }
  }

  async handleWebhook(req: Request, res: Response): Promise<void> {
    res.status(200).send('EVENT_RECEIVED');

    if (!verifySignature(req)) {
      logger.warn('Invalid webhook signature');
      return;
    }

    const body = req.body;
    logger.info('Webhook received:', JSON.stringify(body).substring(0, 200));

    try {
      if (body.object === 'page') {
        for (const entry of body.entry || []) {
          await processMessengerEntry(entry);
        }
      } else if (body.object === 'instagram') {
        for (const entry of body.entry || []) {
          await processInstagramEntry(entry);
        }
      }
    } catch (error) {
      logger.error('Webhook processing error:', error);
    }
  }
}
