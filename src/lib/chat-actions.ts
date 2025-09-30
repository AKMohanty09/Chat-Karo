
'use server';

import clientPromise from './mongodb';
import { ObjectId } from 'mongodb';
import type { Message } from './types';

export async function sendMessage(
  senderEmail: string,
  recipientEmail: string,
  content: string,
  replyTo?: Message['replyTo']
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
      ...(replyTo && { replyTo }),
      deletedFor: [],
    };

    const result = await messagesCollection.insertOne(message);

    if (result.insertedId) {
      const fullMessage = { ...message, _id: result.insertedId.toString() } as Message;
      if (fullMessage.replyTo) {
        fullMessage.replyTo._id = fullMessage.replyTo._id.toString();
      }
      return { success: true, message: fullMessage };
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
        deletedFor: { $ne: user1Email }
      })
      .sort({ timestamp: 1 })
      .toArray();

    return messages.map(msg => ({
        ...msg,
        _id: msg._id.toString(),
        timestamp: new Date(msg.timestamp),
        ...(msg.replyTo && { replyTo: {
            ...msg.replyTo,
            _id: msg.replyTo._id.toString()
        }})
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
  
      // This is a soft delete for the current user. We add them to the deletedFor array for all messages in the chat.
      // A hard delete would be: await messagesCollection.deleteMany(...)
      await messagesCollection.updateMany(
        { 
            $or: [
                { senderEmail: user1Email, recipientEmail: user2Email },
                { senderEmail: user2Email, recipientEmail: user1Email },
            ],
        },
        { $addToSet: { deletedFor: user1Email } }
      );
  
      return { success: true };
    } catch (error) {
      console.error('Error clearing chat:', error);
      return { success: false };
    }
}

export async function deleteMessageForEveryone(messageId: string): Promise<{ success: boolean }> {
  try {
    const client = await clientPromise;
    const db = client.db();
    const messagesCollection = db.collection('messages');
    
    const result = await messagesCollection.updateOne(
      { _id: new ObjectId(messageId) },
      { $set: { 
          content: "This message was deleted",
          deletedForEveryone: true, 
        },
        $unset: { replyTo: "" }
      }
    );
    
    return { success: result.modifiedCount > 0 };
  } catch (error) {
    console.error('Error deleting message for everyone:', error);
    return { success: false };
  }
}

export async function deleteMessageForMe(messageId: string, userEmail: string): Promise<{ success: boolean }> {
  try {
    const client = await clientPromise;
    const db = client.db();
    const messagesCollection = db.collection('messages');

    const result = await messagesCollection.updateOne(
      { _id: new ObjectId(messageId) },
      { $addToSet: { deletedFor: userEmail } }
    );
    
    return { success: result.modifiedCount > 0 };
  } catch (error) {
    console.error('Error deleting message for me:', error);
    return { success: false };
  }
}

    