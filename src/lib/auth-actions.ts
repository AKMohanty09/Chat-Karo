'use server';

import bcrypt from 'bcryptjs';
import clientPromise from './mongodb';
import type { User } from './types';

export type AuthResponse = {
  success: boolean;
  message: string;
  user?: User;
};

export async function registerUser(
  name: string,
  email: string,
  password: string
): Promise<AuthResponse> {
  try {
    const client = await clientPromise;
    const db = client.db();
    const usersCollection = db.collection('users');

    const existingUser = await usersCollection.findOne({ email });
    if (existingUser) {
      return { success: false, message: 'An account with this email already exists.' };
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const result = await usersCollection.insertOne({
      name,
      email,
      password: hashedPassword,
      isOnline: true,
      lastSeen: new Date(),
    });

    if (result.insertedId) {
      const user: User = { name, email, isOnline: true, lastSeen: new Date() };
      return { success: true, message: 'Registration successful!', user };
    } else {
      return { success: false, message: 'Failed to create user.' };
    }
  } catch (error) {
    console.error('Registration error:', error);
    return { success: false, message: 'An internal server error occurred.' };
  }
}

export async function loginUser(email: string, password: string):Promise<AuthResponse> {
    try {
        const client = await clientPromise;
        const db = client.db();
        const usersCollection = db.collection('users');

        const userDoc = await usersCollection.findOne({ email });

        if (!userDoc) {
            return { success: false, message: 'Invalid email or password.' };
        }

        const isPasswordValid = await bcrypt.compare(password, userDoc.password);

        if (!isPasswordValid) {
            return { success: false, message: 'Invalid email or password.' };
        }

        await usersCollection.updateOne({ email }, { $set: { isOnline: true, lastSeen: new Date() } });
        
        const user: User = { name: userDoc.name, email: userDoc.email, isOnline: true, lastSeen: userDoc.lastSeen };
        return { success: true, message: 'Login successful!', user };

    } catch (error) {
        console.error('Login error:', error);
        return { success: false, message: 'An internal server error occurred.' };
    }
}

export async function logoutUser(email: string): Promise<{success: boolean}> {
    try {
        const client = await clientPromise;
        const db = client.db();
        await db.collection('users').updateOne({ email }, { $set: { isOnline: false, lastSeen: new Date() } });
        return { success: true };
    } catch (error) {
        console.error('Logout error:', error);
        return { success: false };
    }
}


export async function getUsers(): Promise<User[]> {
    try {
        const client = await clientPromise;
        const db = client.db();
        const usersCollection = db.collection('users');
        const users = await usersCollection.find({}, { projection: { name: 1, email: 1, isOnline: 1, lastSeen: 1, _id: 0 } }).toArray();
        
        return users.map(u => ({
            name: u.name,
            email: u.email,
            isOnline: u.isOnline,
            lastSeen: u.lastSeen
        })) as User[];

    } catch (error) {
        console.error('Error fetching users:', error);
        return [];
    }
}

export async function updateUserActivity(email: string): Promise<{success: boolean}> {
    try {
        const client = await clientPromise;
        const db = client.db();
        const usersCollection = db.collection('users');

        const user = await usersCollection.findOne({ email }, { projection: { lastSeen: 1 } });
        if (!user) return { success: false };

        const now = new Date();
        const lastSeen = new Date(user.lastSeen);
        const diffInSeconds = (now.getTime() - lastSeen.getTime()) / 1000;
        
        // Only update if last seen is more than 30 seconds ago
        if (diffInSeconds > 30) {
            await usersCollection.updateOne({ email }, { $set: { lastSeen: now, isOnline: true } });
        } else if (!user.isOnline) {
             await usersCollection.updateOne({ email }, { $set: { isOnline: true } });
        }

        return { success: true };
    } catch (error) {
        return { success: false };
    }
}

export async function getUserStatus(email: string): Promise<{isOnline?: boolean; lastSeen?: Date} | null> {
    try {
        const client = await clientPromise;
        const db = client.db();
        const user = await db.collection('users').findOne({ email }, { projection: { isOnline: 1, lastSeen: 1, _id: 0 } });
        if (user) {
            return { isOnline: user.isOnline, lastSeen: user.lastSeen };
        }
        return null;
    } catch (error) {
        console.error('Error fetching user status:', error);
        return null;
    }
}
