'use server';

import clientPromise from './mongodb';
import { ObjectId } from 'mongodb';
import type { Message } from './types';

export async function sendMessage(
  senderEmail: string,
  recipientEmail: string,
  content: string
): Promise<{ success: boolean; message?: Message }> {
  try {
    const client = await clientPromise;
    const db = client.db();
    const messagesCollection = db.collection('messages');

    const message: Omit<Message, '_id'> = {
      senderEmail,
      recipientEmail,
      content,
      timestamp: new Date(),
      status: 'sent',
    };

    const result = await messagesCollection.insertOne(message);

    if (result.insertedId) {
      return { success: true, message: { ...message, _id: result.insertedId.toString() } as Message };
    } else {
      return { success: false };
    }
  } catch (error) {
    console.error('Error sending message:', error);
    return { success: false };
  }
}

export async function getMessages(
  user1Email: string,
  user2Email: string
): Promise<Message[]> {
  try {
    const client = await clientPromise;
    const db = client.db();
    const messagesCollection = db.collection('messages');

    const messages = await messagesCollection
      .find({
        $or: [
          { senderEmail: user1Email, recipientEmail: user2Email },
          { senderEmail: user2Email, recipientEmail: user1Email },
        ],
      })
      .sort({ timestamp: 1 })
      .toArray();

    return messages.map(msg => ({
        ...msg,
        _id: msg._id.toString(),
        timestamp: new Date(msg.timestamp)
    })) as Message[];
  } catch (error) {
    console.error('Error fetching messages:', error);
    return [];
  }
}
