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
    });

    if (result.insertedId) {
      const user: User = { name, email };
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
        
        const user: User = { name: userDoc.name, email: userDoc.email };
        return { success: true, message: 'Login successful!', user };

    } catch (error) {
        console.error('Login error:', error);
        return { success: false, message: 'An internal server error occurred.' };
    }
}

export async function getUsers(): Promise<User[]> {
    try {
        const client = await clientPromise;
        const db = client.db();
        const usersCollection = db.collection('users');
        const users = await usersCollection.find({}, { projection: { name: 1, email: 1, _id: 0 } }).toArray();
        return users as User[];
    } catch (error) {
        console.error('Error fetching users:', error);
        return [];
    }
}
