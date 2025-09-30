export type User = {
  name: string;
  email: string;
  isOnline?: boolean;
  lastSeen?: Date;
  lastMessage?: string;
  lastMessageTimestamp?: Date;
  lastMessageStatus?: 'sent' | 'delivered' | 'read';
  lastMessageSenderEmail?: string;
  unreadCount?: number;
};

export type Message = {
  _id?: string;
  senderEmail: string;
  recipientEmail: string;
  content: string;
  audioUrl?: string;
  timestamp: Date;
  status: 'sent' | 'delivered' | 'read';
  replyTo?: {
    _id: string;
    content: string;
    senderEmail: string;
    audioUrl?: string;
  };
  deletedForEveryone?: boolean;
  deletedFor?: string[];
};
