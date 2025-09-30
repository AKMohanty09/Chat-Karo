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
    
    // Mark messages as read when they are fetched by the recipient
    await messagesCollection.updateMany(
        { recipientEmail: user1Email, senderEmail: user2Email, status: { $ne: 'read' } },
        { $set: { status: 'read' } }
    );
    // Mark our own sent messages as 'delivered' if they were only 'sent', assuming the fetch means the other user is likely online.
    // This is an optimistic update. A more robust system might use web sockets.
    await messagesCollection.updateMany(
        { senderEmail: user1Email, recipientEmail: user2Email, status: 'sent' },
        { $set: { status: 'delivered' } }
    );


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

export async function clearChat(
    user1Email: string,
    user2Email: string
  ): Promise<{ success: boolean }> {
    try {
      const client = await clientPromise;
      const db = client.db();
      const messagesCollection = db.collection('messages');
  
      await messagesCollection.deleteMany({
        $or: [
          { senderEmail: user1Email, recipientEmail: user2Email },
          { senderEmail: user2Email, recipientEmail: user1Email },
        ],
      });
  
      return { success: true };
    } catch (error) {
      console.error('Error clearing chat:', error);
      return { success: false };
    }
}

const getConversationId = (user1: string, user2: string) => [user1, user2].sort().join('-');

export async function setTypingStatus(senderEmail: string, recipientEmail: string, isTyping: boolean): Promise<{ success: boolean }> {
    try {
        const client = await clientPromise;
        const db = client.db();
        const typingCollection = db.collection('typingStatus');
        const conversationId = getConversationId(senderEmail, recipientEmail);

        if (isTyping) {
            await typingCollection.updateOne(
                { conversationId, senderEmail },
                { $set: { timestamp: new Date(), recipientEmail } },
                { upsert: true }
            );
            // Expire typing status after 5 seconds
            await typingCollection.createIndex({ "timestamp": 1 }, { expireAfterSeconds: 5 });

        } else {
            await typingCollection.deleteOne({ conversationId, senderEmail });
        }

        return { success: true };
    } catch (error) {
        console.error('Error setting typing status:', error);
        return { success: false };
    }
}

export async function getTypingStatus(userEmail: string, recipientEmail: string): Promise<{ isTyping: boolean }> {
    try {
        const client = await clientPromise;
        const db = client.db();
        const typingCollection = db.collection('typingStatus');
        const conversationId = getConversationId(userEmail, recipientEmail);
        
        // We are checking if the recipient is typing to the current user
        const typingDoc = await typingCollection.findOne({ conversationId, senderEmail: recipientEmail });
        
        return { isTyping: !!typingDoc };

    } catch (error) {
        console.error('Error getting typing status:', error);
        return { isTyping: false };
    }
}

    