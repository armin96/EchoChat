import mongoose, { Document, Model, Schema } from 'mongoose';
import bcrypt from 'bcryptjs';

export interface IUserSettings {
  showOnlineStatus: boolean;
  readReceipts: boolean;
  notificationsSound: boolean;
  enterToSend: boolean;
  fontSize: number;
  wallpaper: 'pattern' | 'solid' | 'gradient';
  twoFactorEnabled: boolean;
}

export interface IUserDocument extends Document {
  _id: mongoose.Types.ObjectId;
  username: string;
  password: string;
  displayName: string;
  bio: string;
  avatar: string;
  lastSeen: Date;
  settings: IUserSettings;
  comparePassword(candidatePassword: string): Promise<boolean>;
}

const userSchema = new Schema<IUserDocument>(
  {
    username: {
      type: String,
      unique: true,
      required: true,
      trim: true,
      lowercase: true,
      minlength: [3, 'Username must be at least 3 characters long'],
    },
    password: {
      type: String,
      required: true,
    },
    displayName: {
      type: String,
      default: '',
    },
    bio: {
      type: String,
      default: 'Available on EchoChat',
    },
    avatar: {
      type: String,
      default: '',
    },
    lastSeen: {
      type: Date,
      default: Date.now,
    },
    settings: {
      type: Schema.Types.Mixed,
      default: () => ({
        showOnlineStatus: true,
        readReceipts: true,
        notificationsSound: true,
        enterToSend: true,
        fontSize: 14,
        wallpaper: 'pattern',
        twoFactorEnabled: false,
      }),
    },
  },
  { timestamps: true }
);

userSchema.pre<IUserDocument>('save', async function (next) {
  if (!this.isModified('password')) return next();
  try {
    const salt = await bcrypt.genSalt(10);
    this.password = await bcrypt.hash(this.password, salt);
    next();
  } catch (err: any) {
    next(err);
  }
});

userSchema.methods.comparePassword = async function (candidatePassword: string): Promise<boolean> {
  return bcrypt.compare(candidatePassword, this.password);
};

export const User: Model<IUserDocument> = mongoose.model<IUserDocument>('User', userSchema);
