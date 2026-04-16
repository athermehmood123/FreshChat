import mongoose, { Document, Schema } from 'mongoose';

export interface IIntegration extends Document {
  workspaceId: mongoose.Types.ObjectId;
  platform: 'facebook' | 'instagram';
  pageId: string;
  pageName: string;
  pageAccessToken: string;
  profileId: string;
  profileName: string;
  isActive: boolean;
  connectedAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

const integrationSchema = new Schema<IIntegration>(
  {
    workspaceId: {
      type: Schema.Types.ObjectId,
      ref: 'Workspace',
      required: true,
      index: true,
    },
    platform: {
      type: String,
      enum: ['facebook', 'instagram'],
      required: true,
    },
    pageId: {
      type: String,
      required: true,
    },
    pageName: {
      type: String,
      required: true,
    },
    pageAccessToken: {
      type: String,
      required: true,
    },
    profileId: {
      type: String,
      required: true,
    },
    profileName: {
      type: String,
      default: '',
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    connectedAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  }
);

integrationSchema.index({ workspaceId: 1, platform: 1, pageId: 1 }, { unique: true });

export const Integration = mongoose.model<IIntegration>('Integration', integrationSchema);
