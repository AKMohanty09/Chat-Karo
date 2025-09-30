export type User = {
  name: string;
  email: string;
};

export type Message = {
  _id?: string;
  senderEmail: string;
  recipientEmail: string;
  content: string;
  timestamp: Date;
  status: 'sent' | 'delivered' | 'read';
};
