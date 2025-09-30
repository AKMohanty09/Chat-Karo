
"use client";

import { useAuth } from "@/components/providers/auth-provider";
import { useRouter, useParams } from "next/navigation";
import { useEffect, useState, useMemo, useRef, useCallback } from "react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ArrowLeft, Send, Trash2, X, AlertTriangle, Ban } from "lucide-react";
import { getMessages, sendMessage, clearChat, deleteMessageForEveryone, deleteMessageForMe } from "@/lib/chat-actions";
import { getUserStatus } from "@/lib/auth-actions";
import type { Message } from "@/lib/types";
import { ChatBubble } from "./chat-bubble";
import { formatDistanceToNow } from "date-fns";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";


const ChatSkeleton = () => (
    <div className="space-y-4">
        <div className="flex items-end gap-2 justify-start">
            <Skeleton className="h-16 w-48 rounded-lg" />
        </div>
        <div className="flex items-end gap-2 justify-end">
            <Skeleton className="h-20 w-56 rounded-lg" />
        </div>
        <div className="flex items-end gap-2 justify-start">
            <Skeleton className="h-12 w-40 rounded-lg" />
        </div>
        <div className="flex items-end gap-2 justify-end">
            <Skeleton className="h-16 w-48 rounded-lg" />
        </div>
    </div>
);


export default function ChatPage() {
  const { user, loading, emergencyLogout } = useAuth();
  const router = useRouter();
  const params = useParams();
  const recipientEmail = useMemo(() => decodeURIComponent(params.email as string), [params.email]);
  const [recipientName, setRecipientName] = useState("");
  const [recipientStatus, setRecipientStatus] = useState<{isOnline?: boolean, lastSeen?: Date} | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState("");
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const [isClearAlertOpen, setIsClearAlertOpen] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);
  const [replyingTo, setReplyingTo] = useState<Message | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  
  const [messageToDelete, setMessageToDelete] = useState<Message | null>(null);
  const [isDeleteAlertOpen, setIsDeleteAlertOpen] = useState(false);


  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  const fetchChatData = useCallback(async () => {
    if (user) {
      const [fetchedMessages, status] = await Promise.all([
        getMessages(user.email, recipientEmail),
        getUserStatus(recipientEmail),
      ]);

      setMessages(fetchedMessages);

      if (status) {
        setRecipientName(status.name || "");
        setRecipientStatus({
            isOnline: status.isOnline,
            lastSeen: status.lastSeen ? new Date(status.lastSeen) : undefined
        });
      }
      if(initialLoading) setInitialLoading(false);
    }
  }, [user, recipientEmail, initialLoading]);


  useEffect(() => {
    if (!loading && !user) {
      router.push("/login");
    }
  }, [user, loading, router]);
  
  useEffect(() => {
    if(recipientEmail && !recipientName) {
        const namePart = recipientEmail.split('@')[0];
        const capitalizedName = namePart.charAt(0).toUpperCase() + namePart.slice(1);
        setRecipientName(capitalizedName);
    }
  }, [recipientEmail, recipientName]);

  useEffect(() => {
    fetchChatData();

    const interval = setInterval(fetchChatData, 2000);

    return () => {
        clearInterval(interval);
    }
  }, [fetchChatData]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);


  if (loading || !user) {
    return (
        <div className="flex flex-col h-screen bg-background">
             <header className="flex h-16 items-center justify-between border-b bg-card px-4 md:px-6 sticky top-0 z-10">
                <div className="flex items-center gap-4">
                    <Skeleton className="h-8 w-8" />
                    <div className="flex items-center gap-3">
                        <Skeleton className="h-10 w-10 rounded-full" />
                        <div>
                            <Skeleton className="h-4 w-24 mb-1" />
                            <Skeleton className="h-3 w-16" />
                        </div>
                    </div>
                </div>
                <Skeleton className="h-8 w-8" />
            </header>
            <main className="flex-1 overflow-y-auto p-4 md:p-6"><ChatSkeleton /></main>
             <footer className="border-t bg-card p-4 md:p-6 sticky bottom-0">
                <div className="flex items-center gap-2">
                    <Skeleton className="h-10 flex-1" />
                    <Skeleton className="h-10 w-20" />
                </div>
            </footer>
        </div>
    );
  }
  
  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newMessage.trim() === "") return;

    const replyToData = replyingTo ? {
      _id: replyingTo._id!,
      content: replyingTo.content,
      senderEmail: replyingTo.senderEmail,
    } : undefined;

    const response = await sendMessage(user.email, recipientEmail, newMessage.trim(), replyToData);

    if (response.success && response.message) {
      setMessages(prev => [...prev, response.message!]);
      setNewMessage("");
      setReplyingTo(null);
    }
  };
  
  const handleClearChat = async () => {
    if(user) {
        const response = await clearChat(user.email, recipientEmail);
        if (response.success) {
            setMessages([]);
        }
        setIsClearAlertOpen(false);
    }
  };

  const handleDeleteMessage = (message: Message) => {
    setMessageToDelete(message);
    setIsDeleteAlertOpen(true);
  };
  
  const confirmDelete = async (type: 'me' | 'everyone') => {
    if (!messageToDelete || !user) return;

    if (type === 'everyone') {
      const response = await deleteMessageForEveryone(messageToDelete._id!);
      if (response.success) {
        setMessages(prev =>
          prev.map(msg =>
            msg._id === messageToDelete._id
              ? { ...msg, content: "This message was deleted", deletedForEveryone: true, replyTo: undefined }
              : msg
          )
        );
      }
    } else {
      const response = await deleteMessageForMe(messageToDelete._id!, user.email);
      if (response.success) {
        setMessages(prev => prev.filter(msg => msg._id !== messageToDelete._id));
      }
    }
    setIsDeleteAlertOpen(false);
    setMessageToDelete(null);
  };


  const handleStartReply = (message: Message) => {
    setReplyingTo(message);
    inputRef.current?.focus();
  };
  
  const handleTyping = (e: React.ChangeEvent<HTMLInputElement>) => {
    setNewMessage(e.target.value);
  }
  
  const repliedContentPreview = () => {
    if(!replyingTo) return null;
    return <p className="text-muted-foreground truncate">{replyingTo.content}</p>
  }


  const recipientInitial = recipientName ? recipientName.charAt(0).toUpperCase() : "?";

  const renderStatus = () => {
    if (recipientStatus?.isOnline) {
      return <p className="text-xs text-chart-2">Online</p>;
    }
    if (recipientStatus?.lastSeen) {
      return <p className="text-xs text-muted-foreground">Last seen {formatDistanceToNow(recipientStatus.lastSeen, { addSuffix: true })}</p>
    }
    return <p className="text-xs text-muted-foreground">Offline</p>;
  }

  return (
    <div className="flex flex-col h-screen bg-background">
      <header className="flex h-16 items-center justify-between border-b bg-card px-4 md:px-6 sticky top-0 z-10">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => router.back()}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div className="flex items-center gap-3">
             <Avatar>
                <AvatarFallback>{recipientInitial}</AvatarFallback>
             </Avatar>
             <div>
                <p className="font-semibold">{recipientName}</p>
                {renderStatus()}
             </div>
          </div>
        </div>
        <div className="flex items-center gap-2">
            <Button variant="destructive" size="icon" onClick={emergencyLogout}>
                <AlertTriangle className="h-5 w-5" />
                <span className="sr-only">Emergency Logout</span>
            </Button>
            <Button variant="ghost" size="icon" onClick={() => setIsClearAlertOpen(true)}>
                <Trash2 className="h-5 w-5" />
                <span className="sr-only">Clear Chat</span>
            </Button>
        </div>
      </header>

      <main className="flex-1 overflow-y-auto p-4 md:p-6">
        { initialLoading ? <ChatSkeleton /> :
            <div className="space-y-4">
            {messages.map((msg, index) => (
                <ChatBubble 
                    key={index} 
                    message={msg} 
                    isSender={msg.senderEmail === user.email}
                    recipientName={recipientName}
                    onReply={handleStartReply}
                    onDelete={() => handleDeleteMessage(msg)}
                />
            ))}
            <div ref={messagesEndRef} />
            </div>
        }
      </main>

      <footer className="border-t bg-card p-4 md:p-6 sticky bottom-0">
         {replyingTo && (
            <div className="bg-muted p-2 rounded-t-md flex justify-between items-center text-sm">
                <div className="border-l-2 border-primary pl-2">
                    <p className="font-bold">Replying to {replyingTo.senderEmail === user.email ? 'yourself' : recipientName}</p>
                    {repliedContentPreview()}
                </div>
                <Button variant="ghost" size="icon" onClick={() => setReplyingTo(null)}>
                    <X className="h-4 w-4" />
                </Button>
            </div>
         )}
        <form onSubmit={handleSendMessage} className="flex items-center gap-2">
            <Input
            ref={inputRef}
            placeholder="Type a message..."
            className={cn("flex-1", replyingTo ? "rounded-t-none" : "")}
            value={newMessage}
            onChange={handleTyping}
            />
            {newMessage.trim() && (
                <Button type="submit">
                    <Send className="h-5 w-5" />
                    <span className="sr-only">Send</span>
                </Button>
            )}
        </form>
      </footer>
      <AlertDialog open={isClearAlertOpen} onOpenChange={setIsClearAlertOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone. This will permanently delete your
              chat history with {recipientName}.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleClearChat}>Continue</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={isDeleteAlertOpen} onOpenChange={setIsDeleteAlertOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete message?</AlertDialogTitle>
            {messageToDelete?.senderEmail === user?.email ? (
                <AlertDialogDescription>
                    This will permanently delete this message.
                </AlertDialogDescription>
            ) : (
                 <AlertDialogDescription>
                    This will permanently delete this message from your view.
                </AlertDialogDescription>
            )}
           
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setMessageToDelete(null)}>Cancel</AlertDialogCancel>
             <div className="flex flex-col sm:flex-row gap-2">
                <AlertDialogAction onClick={() => confirmDelete('me')}>
                  Delete for me
                </AlertDialogAction>
                {messageToDelete?.senderEmail === user?.email && (
                  <AlertDialogAction
                    onClick={() => confirmDelete('everyone')}
                    className={cn(buttonVariants({ variant: "destructive" }))}
                  >
                    Delete for everyone
                  </AlertDialogAction>
                )}
            </div>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
