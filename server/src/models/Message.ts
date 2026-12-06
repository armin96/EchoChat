import mongoose, { Document, Model, Schema } from 'mongoose';

export interface IMessageDocument extends Document {
  senderId: string;
  senderName?: string;
  receiverId?: string;
  groupId?: string;
  content: string;
  type: 'text' | 'image' | 'video' | 'audio' | 'application';
  fileName: string;
  forwardedFrom?: string;
  replyTo?: {
    _id?: string;
    senderId: string;
    senderName: string;
    content: string;
    type?: string;
  };
  reactions: Record<string, string[]>;
  isEdited: boolean;
  isPinned?: boolean;
  timestamp: Date;
}

const messageSchema = new Schema<IMessageDocument>({
  senderId: { type: String, required: true },
  senderName: { type: String, default: '' },
  receiverId: { type: String, default: '' },
  groupId: { type: String, default: '' },
  content: { type: String, required: true },
  type: {
    type: String,
    enum: ['text', 'image', 'video', 'audio', 'application'],
    default: 'text',
  },
  fileName: { type: String, default: '' },
  forwardedFrom: { type: String, default: '' },
  replyTo: {
    _id: String,
    senderId: String,
    senderName: String,
    content: String,
    type: String,
  },
  reactions: { type: Schema.Types.Mixed, default: {} },
  isEdited: { type: Boolean, default: false },
  isPinned: { type: Boolean, default: false },
  timestamp: { type: Date, default: Date.now },
});

messageSchema.index({ senderId: 1, receiverId: 1, timestamp: 1 });

export const Message: Model<IMessageDocument> = mongoose.model<IMessageDocument>('Message', messageSchema);
