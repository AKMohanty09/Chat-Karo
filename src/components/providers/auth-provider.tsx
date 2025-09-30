"use client";

import React, { createContext, useContext, useState, useEffect, ReactNode, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { useToast } from '@/hooks/use-toast';
import type { User } from '@/lib/types';
import { loginUser, registerUser, logoutUser, updateUserActivity } from '@/lib/auth-actions';

interface AuthContextType {
  user: User | null;
  loading: boolean;
  login: (email: string, pass: string) => Promise<void>;
  register: (name: string, email: string, pass: string) => Promise<void>;
  logout: () => void;
  emergencyLogout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();
  const { toast } = useToast();

  useEffect(() => {
    try {
      const storedUser = sessionStorage.getItem('chatkaro-user');
      if (storedUser) {
        setUser(JSON.parse(storedUser));
      }
    } catch (error) {
      console.error("Failed to parse user from sessionStorage", error);
      sessionStorage.removeItem('chatkaro-user');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let activityInterval: NodeJS.Timeout;
    if (user) {
      // Update activity every 30 seconds
      activityInterval = setInterval(() => {
        updateUserActivity(user.email);
      }, 30000);
    }
    return () => {
      if (activityInterval) {
        clearInterval(activityInterval);
      }
    };
  }, [user]);

  const login = useCallback(async (email: string, pass: string) => {
    const response = await loginUser(email, pass);
    if (response.success && response.user) {
      sessionStorage.setItem('chatkaro-user', JSON.stringify(response.user));
      setUser(response.user);
      router.push('/dashboard');
    } else {
      toast({
        variant: 'destructive',
        title: 'Login Failed',
        description: response.message,
      });
    }
  }, [router, toast]);

  const register = useCallback(async (name: string, email: string, pass:string) => {
    const response = await registerUser(name, email, pass);
    if (response.success && response.user) {
        sessionStorage.setItem('chatkaro-user', JSON.stringify(response.user));
        setUser(response.user);
        router.push('/dashboard');
    } else {
        toast({
            variant: 'destructive',
            title: 'Registration Failed',
            description: response.message,
        });
    }
  }, [router, toast]);

  const logout = useCallback(async () => {
    if (user) {
        await logoutUser(user.email);
    }
    sessionStorage.removeItem('chatkaro-user');
    setUser(null);
    router.push('/login');
  }, [user, router]);

  const emergencyLogout = useCallback(async () => {
    if (user) {
        await logoutUser(user.email);
    }
    sessionStorage.removeItem('chatkaro-user');
    setUser(null);
    window.location.href = 'https://www.google.com';
  }, [user]);

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout, emergencyLogout }}>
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
