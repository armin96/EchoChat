export interface IUserSettings {
  showOnlineStatus: boolean;
  readReceipts: boolean;
  notificationsSound: boolean;
  enterToSend: boolean;
  fontSize: number;
  wallpaper: 'pattern' | 'solid' | 'gradient';
  twoFactorEnabled: boolean;
}

export interface IUser {
  _id: string;
  username: string;
  displayName: string;
  bio?: string;
  avatar: string;
  lastSeen?: string | Date;
  settings?: IUserSettings;
  lastMessage?: {
    content: string;
    timestamp: string;
    senderId: string;
  } | null;
  createdAt?: string;
  updatedAt?: string;
}

export type MessageType = 'text' | 'image' | 'video' | 'audio' | 'application';

export interface IReplyTo {
  _id?: string;
  senderId: string;
  senderName: string;
  content: string;
  type?: MessageType;
}

export interface IGroup {
  _id: string;
  name: string;
  description?: string;
  avatar?: string;
  members: string[];
  createdBy: string;
  isChannel?: boolean;
  lastMessage?: {
    content: string;
    timestamp: string;
    senderId: string;
  } | null;
}

export interface ICallLog {
  _id: string;
  callerId: string;
  callerName: string;
  receiverId: string;
  receiverName: string;
  callType: 'audio' | 'video';
  status: 'completed' | 'missed' | 'rejected';
  timestamp: string;
}

export interface IMessage {
  _id?: string;
  senderId: string;
  senderName?: string;
  receiverId?: string;
  groupId?: string;
  content: string;
  type: MessageType;
  fileName?: string;
  forwardedFrom?: string;
  replyTo?: IReplyTo;
  reactions?: Record<string, string[]>;
  isEdited?: boolean;
  isPinned?: boolean;
  timestamp: string | Date;
}

export interface ITheme {
  id: string;
  name: string;
  category: 'dark' | 'light';
  primary: string;
  primaryHover: string;
  bg: string;
  chatBg: string;
  sidebar: string;
  railBg: string;
  header: string;
  composerBg: string;
  bubbleMine: string;
  bubbleMineText: string;
  bubbleTheirs: string;
  bubbleTheirsText: string;
  textMain: string;
  textMuted: string;
  textFaint: string;
  border: string;
  inputBg: string;
  cardHover: string;
  cardActive: string;
  modalBg: string;
}

export interface IIncomingCall {
  callerName: string;
  callerId: string;
  channelName: string;
}

export interface IZoomedImage {
  src: string;
  name: string;
}

export type AuthMode = 'login' | 'register';
