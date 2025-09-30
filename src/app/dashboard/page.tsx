"use client";

import { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/components/providers/auth-provider";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ThemeToggle } from "@/components/theme-toggle";
import { LogOut, MessageCircle, Check, CheckCheck } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { getDashboardUsers, updateUserActivity } from "@/lib/auth-actions";
import type { User } from "@/lib/types";
import { formatDistanceToNow, format } from "date-fns";
import { Badge } from "@/components/ui/badge";

const MessageStatus = ({ status }: { status: 'sent' | 'delivered' | 'read' }) => {
    if (status === 'read') return <CheckCheck className="h-4 w-4 text-chart-2" />;
    if (status === 'delivered') return <CheckCheck className="h-4 w-4 text-muted-foreground" />;
    return <Check className="h-4 w-4 text-muted-foreground" />;
};


export default function DashboardPage() {
  const { user, loading, logout } = useAuth();
  const router = useRouter();
  const [users, setUsers] = useState<User[]>([]);
  const [usersLoading, setUsersLoading] = useState(true);

  const fetchUsers = useCallback(async () => {
    if (user) {
      await updateUserActivity(user.email);
      const fetchedUsers = await getDashboardUsers(user.email);
      setUsers(fetchedUsers);
      if (usersLoading) setUsersLoading(false);
    }
  }, [user, usersLoading]);

  useEffect(() => {
    if (!loading && !user) {
      router.push("/login");
    }
  }, [user, loading, router]);

  useEffect(() => {
    fetchUsers(); // Initial fetch
    const interval = setInterval(fetchUsers, 5000); // Fetch every 5 seconds
    return () => clearInterval(interval); // Cleanup on component unmount
  }, [fetchUsers]);

  if (loading || !user) {
    return (
      <div className="flex flex-col min-h-screen">
        <header className="flex h-16 items-center justify-between border-b bg-card px-4 md:px-6">
          <Skeleton className="h-8 w-32" />
          <div className="flex items-center gap-4">
            <Skeleton className="h-10 w-10" />
            <Skeleton className="h-10 w-10 rounded-full" />
          </div>
        </header>
        <main className="flex-1 p-4 md:p-10">
          <div className="mx-auto max-w-2xl">
            <Card>
              <CardHeader>
                <Skeleton className="h-8 w-48" />
              </CardHeader>
              <CardContent className="space-y-4">
                <Skeleton className="h-6 w-full" />
                <Skeleton className="h-6 w-3/4" />
              </CardContent>
            </Card>
          </div>
        </main>
      </div>
    );
  }

  const userInitial = user.name ? user.name.charAt(0).toUpperCase() : "?";
  
  const openChat = (email: string) => {
    router.push(`/chat/${encodeURIComponent(email)}`);
  };
  
  const formatTimestamp = (timestamp?: Date) => {
    if (!timestamp) return '';
    const now = new Date();
    const isToday = now.toDateString() === timestamp.toDateString();
    if (isToday) {
        return format(timestamp, 'p');
    }
    return format(timestamp, 'dd/MM/yy');
  };

  return (
    <div className="flex flex-col min-h-screen bg-background">
      <header className="flex h-16 shrink-0 items-center justify-between border-b bg-card px-4 md:px-6 sticky top-0 z-10">
        <div className="flex items-center gap-2">
            <MessageCircle className="h-6 w-6 text-primary" />
            <span className="text-xl font-bold">Chatkaro</span>
        </div>
        <div className="flex items-center gap-4">
          <ThemeToggle />
          <div className="flex items-center gap-2">
            <Avatar className="h-10 w-10 border-2 border-primary">
              <AvatarFallback>{userInitial}</AvatarFallback>
            </Avatar>
            <span className="hidden sm:inline font-medium">{user.name}</span>
          </div>
          <Button variant="outline" size="icon" onClick={logout}>
            <LogOut className="h-4 w-4" />
            <span className="sr-only">Logout</span>
          </Button>
        </div>
      </header>
      <main className="flex-1 p-4 md:p-10">
        <div className="mx-auto max-w-2xl">
          <Card className="shadow-lg">
            <CardHeader>
              <CardTitle className="text-2xl">Chats</CardTitle>
            </CardHeader>
            <CardContent className="space-y-1">
              {usersLoading ? (
                <div className="space-y-4 p-4">
                  {[...Array(3)].map((_, i) => (
                    <div key={i} className="flex items-center space-x-4">
                      <Skeleton className="h-12 w-12 rounded-full" />
                      <div className="flex-1 space-y-2">
                        <Skeleton className="h-4 w-3/4" />
                        <Skeleton className="h-4 w-1/2" />
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                users.map((u) => (
                  <div 
                    key={u.email} 
                    className="flex items-center space-x-4 rounded-md p-4 cursor-pointer hover:bg-muted"
                    onClick={() => openChat(u.email)}
                  >
                    <div className="relative">
                      <Avatar className="h-12 w-12 border-2 border-primary">
                        <AvatarFallback>{u.name.charAt(0).toUpperCase()}</AvatarFallback>
                      </Avatar>
                      {u.isOnline && <div className="absolute bottom-0 right-0 h-3.5 w-3.5 rounded-full bg-green-500 border-2 border-background" />}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex justify-between items-center">
                        <p className="text-sm font-medium leading-none truncate">
                          {u.name}
                        </p>
                        <p className="text-xs text-muted-foreground">{formatTimestamp(u.lastMessageTimestamp)}</p>
                      </div>
                      <div className="flex justify-between items-center mt-1">
                        <div className="flex items-center gap-1 text-sm text-muted-foreground truncate">
                           {u.lastMessageSenderEmail === user.email && u.lastMessageStatus && <MessageStatus status={u.lastMessageStatus} />}
                           <p className="truncate">{u.lastMessage || 'No messages yet'}</p>
                        </div>
                        {u.unreadCount && u.unreadCount > 0 && (
                            <Badge className="h-5 w-5 flex items-center justify-center p-0">{u.unreadCount}</Badge>
                        )}
                      </div>
                    </div>
                  </div>
                ))
              )}
               { !usersLoading && users.length === 0 && (
                <p className="text-center text-muted-foreground pt-4">No conversations yet.</p>
               )}
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
}
