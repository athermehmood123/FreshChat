import mongoose, { Document, Schema } from 'mongoose';

export interface IUser extends Document {
  username: string;
  role: string;
  workspaceIds: mongoose.Types.ObjectId[];
  isActive: boolean;
}

const userSchema = new Schema<IUser>(
  {
    username: { type: String, required: true, unique: true },
    role: { type: String, required: true },
    workspaceIds: [{ type: Schema.Types.ObjectId, ref: 'Workspace' }],
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export const User = mongoose.model<IUser>('User', userSchema);
