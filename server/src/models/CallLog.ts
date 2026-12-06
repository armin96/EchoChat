import mongoose, { Document, Model, Schema } from 'mongoose';

export interface ICallLogDocument extends Document {
  callerId: string;
  callerName: string;
  receiverId: string;
  receiverName: string;
  callType: 'audio' | 'video';
  status: 'completed' | 'missed' | 'rejected';
  timestamp: Date;
}

const callLogSchema = new Schema<ICallLogDocument>({
  callerId: { type: String, required: true },
  callerName: { type: String, required: true },
  receiverId: { type: String, required: true },
  receiverName: { type: String, required: true },
  callType: { type: String, enum: ['audio', 'video'], default: 'audio' },
  status: { type: String, enum: ['completed', 'missed', 'rejected'], default: 'completed' },
  timestamp: { type: Date, default: Date.now },
});

export const CallLog: Model<ICallLogDocument> = mongoose.model<ICallLogDocument>('CallLog', callLogSchema);
