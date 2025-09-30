export type User = {
  name: string;
  email: string;
  isOnline?: boolean;
  lastSeen?: Date;
};

export type Message = {
  _id?: string;
  senderEmail: string;
  recipientEmail: string;
  content: string;
  timestamp: Date;
  status: 'sent' | 'delivered' | 'read';
};

export type TypingStatus = {
  conversationId: string;
  senderEmail: string;
  recipientEmail: string;
  timestamp: Date;
};
