"use client";

import React, { createContext, useContext, useState, useEffect, ReactNode, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { useToast } from '@/hooks/use-toast';
import type { User } from '@/lib/types';

interface AuthContextType {
  user: User | null;
  loading: boolean;
  login: (email: string, pass: string) => Promise<void>;
  register: (name: string, email: string, pass: string) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();
  const { toast } = useToast();

  useEffect(() => {
    try {
      const storedUser = localStorage.getItem('chatkaro-user');
      if (storedUser) {
        setUser(JSON.parse(storedUser));
      }
    } catch (error) {
      console.error("Failed to parse user from localStorage", error);
      localStorage.removeItem('chatkaro-user');
    } finally {
      setLoading(false);
    }
  }, []);

  const login = useCallback(async (email: string, pass: string) => {
    // This is a mock login. In a real app, you'd call an API.
    try {
      const storedUsers = JSON.parse(localStorage.getItem('chatkaro-users') || '{}');
      if (storedUsers[email] && storedUsers[email].password === pass) {
        const loggedInUser = { name: storedUsers[email].name, email };
        localStorage.setItem('chatkaro-user', JSON.stringify(loggedInUser));
        setUser(loggedInUser);
        router.push('/dashboard');
      } else {
        toast({
          variant: 'destructive',
          title: 'Login Failed',
          description: 'Invalid email or password.',
        });
      }
    } catch (error) {
      toast({
        variant: 'destructive',
        title: 'An error occurred',
        description: 'Please try again later.',
      });
    }
  }, [router, toast]);

  const register = useCallback(async (name: string, email: string, pass: string) => {
    // This is a mock registration.
    try {
      const storedUsers = JSON.parse(localStorage.getItem('chatkaro-users') || '{}');
      if (storedUsers[email]) {
        toast({
          variant: 'destructive',
          title: 'Registration Failed',
          description: 'An account with this email already exists.',
        });
        return;
      }
      
      storedUsers[email] = { name, password: pass };
      localStorage.setItem('chatkaro-users', JSON.stringify(storedUsers));

      const newUser = { name, email };
      localStorage.setItem('chatkaro-user', JSON.stringify(newUser));
      setUser(newUser);
      router.push('/dashboard');
    } catch (error) {
      toast({
        variant: 'destructive',
        title: 'An error occurred',
        description: 'Please try again later.',
      });
    }
  }, [router, toast]);

  const logout = useCallback(() => {
    localStorage.removeItem('chatkaro-user');
    setUser(null);
    router.push('/login');
  }, [router]);

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
