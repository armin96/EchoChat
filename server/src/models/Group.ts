import mongoose, { Document, Model, Schema } from 'mongoose';

export interface IGroupDocument extends Document {
  _id: mongoose.Types.ObjectId;
  name: string;
  description: string;
  avatar: string;
  members: string[];
  createdBy: string;
  isChannel: boolean;
  createdAt: Date;
}

const groupSchema = new Schema<IGroupDocument>(
  {
    name: { type: String, required: true, trim: true },
    description: { type: String, default: '' },
    avatar: { type: String, default: '' },
    members: { type: [String], default: [] },
    createdBy: { type: String, required: true },
    isChannel: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export const Group: Model<IGroupDocument> = mongoose.model<IGroupDocument>('Group', groupSchema);
