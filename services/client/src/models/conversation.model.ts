import mongoose, { Document, Schema } from 'mongoose';

export interface IConversation extends Document {
  workspaceId: mongoose.Types.ObjectId;
  integrationId: mongoose.Types.ObjectId;
  platform: 'facebook' | 'instagram';
  contactId: string;
  contactName: string;
  pageId: string;
  lastMessage: string;
  lastMessageAt: Date;
  unreadCount: number;
  createdAt: Date;
  updatedAt: Date;
}

const conversationSchema = new Schema<IConversation>(
  {
    workspaceId: {
      type: Schema.Types.ObjectId,
      ref: 'Workspace',
      required: true,
      index: true,
    },
    integrationId: {
      type: Schema.Types.ObjectId,
      ref: 'Integration',
      required: true,
    },
    platform: {
      type: String,
      enum: ['facebook', 'instagram'],
      required: true,
    },
    contactId: {
      type: String,
      required: true,
    },
    contactName: {
      type: String,
      default: 'Unknown',
    },
    pageId: {
      type: String,
      required: true,
    },
    lastMessage: {
      type: String,
      default: '',
    },
    lastMessageAt: {
      type: Date,
      default: Date.now,
    },
    unreadCount: {
      type: Number,
      default: 0,
    },
  },
  {
    timestamps: true,
  }
);

conversationSchema.index(
  { workspaceId: 1, platform: 1, contactId: 1, pageId: 1 },
  { unique: true }
);
conversationSchema.index({ workspaceId: 1, lastMessageAt: -1 });

export const Conversation = mongoose.model<IConversation>('Conversation', conversationSchema);
