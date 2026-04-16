import mongoose, { Document, Schema } from 'mongoose';

export interface IMessage extends Document {
  conversationId: mongoose.Types.ObjectId;
  workspaceId: mongoose.Types.ObjectId;
  senderId: string;
  senderName: string;
  text: string;
  direction: 'inbound' | 'outbound';
  platform: 'facebook' | 'instagram';
  metaMessageId: string;
  messageType: 'message' | 'comment';
  timestamp: Date;
  createdAt: Date;
  updatedAt: Date;
}

const messageSchema = new Schema<IMessage>(
  {
    conversationId: {
      type: Schema.Types.ObjectId,
      ref: 'Conversation',
      required: true,
      index: true,
    },
    workspaceId: {
      type: Schema.Types.ObjectId,
      ref: 'Workspace',
      required: true,
      index: true,
    },
    senderId: {
      type: String,
      required: true,
    },
    senderName: {
      type: String,
      default: 'Unknown',
    },
    text: {
      type: String,
      required: true,
    },
    direction: {
      type: String,
      enum: ['inbound', 'outbound'],
      required: true,
    },
    platform: {
      type: String,
      enum: ['facebook', 'instagram'],
      required: true,
    },
    metaMessageId: {
      type: String,
      sparse: true,
      unique: true,
    },
    messageType: {
      type: String,
      enum: ['message', 'comment'],
      default: 'message',
    },
    timestamp: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  }
);

messageSchema.index({ conversationId: 1, timestamp: 1 });

export const Message = mongoose.model<IMessage>('Message', messageSchema);
