"use client";

import { useAuth } from "@/components/providers/auth-provider";
import { useRouter, useParams } from "next/navigation";
import { useEffect, useState, useMemo, useRef, useCallback } from "react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ArrowLeft, Send, Trash2 } from "lucide-react";
import { getMessages, sendMessage, clearChat, setTypingStatus, getTypingStatus } from "@/lib/chat-actions";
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

export default function ChatPage() {
  const { user, loading } = useAuth();
  const router = useRouter();
  const params = useParams();
  const recipientEmail = useMemo(() => decodeURIComponent(params.email as string), [params.email]);
  const [recipientName, setRecipientName] = useState("");
  const [recipientStatus, setRecipientStatus] = useState<{isOnline?: boolean, lastSeen?: Date} | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState("");
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const [isClearAlertOpen, setIsClearAlertOpen] = useState(false);
  const [isRecipientTyping, setIsRecipientTyping] = useState(false);
  const typingTimeoutRef = useRef<NodeJS.Timeout | null>(null);


  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  const fetchMessagesAndStatus = useCallback(async () => {
    if (user) {
      const fetchedMessages = await getMessages(user.email, recipientEmail);
      setMessages(fetchedMessages);
      const status = await getUserStatus(recipientEmail);
      if (status) {
        setRecipientStatus({
            isOnline: status.isOnline,
            lastSeen: status.lastSeen ? new Date(status.lastSeen) : undefined
        });
      }
    }
  }, [user, recipientEmail]);

  const checkTypingStatus = useCallback(async () => {
    if(user) {
        const { isTyping } = await getTypingStatus(user.email, recipientEmail);
        setIsRecipientTyping(isTyping);
    }
  }, [user, recipientEmail]);

  useEffect(() => {
    if (!loading && !user) {
      router.push("/login");
    }
  }, [user, loading, router]);
  
  useEffect(() => {
    if(recipientEmail) {
        const namePart = recipientEmail.split('@')[0];
        const capitalizedName = namePart.charAt(0).toUpperCase() + namePart.slice(1);
        setRecipientName(capitalizedName);
    }
  }, [recipientEmail]);

  useEffect(() => {
    fetchMessagesAndStatus();
    checkTypingStatus();

    const messagesInterval = setInterval(fetchMessagesAndStatus, 2000);
    const typingInterval = setInterval(checkTypingStatus, 1000);

    return () => {
        clearInterval(messagesInterval);
        clearInterval(typingInterval);
    }
  }, [fetchMessagesAndStatus, checkTypingStatus]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);


  if (loading || !user) {
    return <div>Loading...</div>;
  }
  
  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newMessage.trim() === "") return;

    const response = await sendMessage(user.email, recipientEmail, newMessage.trim());
    if (response.success && response.message) {
      setMessages(prev => [...prev, response.message!]);
      setNewMessage("");
      if(typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
      setTypingStatus(user.email, recipientEmail, false);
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
  
  const handleTyping = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setNewMessage(value);

    if(!user) return;

    if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
    }

    if (value.trim() !== '') {
        setTypingStatus(user.email, recipientEmail, true);
        typingTimeoutRef.current = setTimeout(() => {
            setTypingStatus(user.email, recipientEmail, false);
        }, 3000);
    } else {
        setTypingStatus(user.email, recipientEmail, false);
    }
  }

  const recipientInitial = recipientName ? recipientName.charAt(0).toUpperCase() : "?";

  const renderStatus = () => {
    if (isRecipientTyping) {
        return <p className="text-xs text-green-500">typing...</p>;
    }
    if (recipientStatus?.isOnline) {
      return <p className="text-xs text-green-500">Online</p>;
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
        <Button variant="ghost" size="icon" onClick={() => setIsClearAlertOpen(true)}>
            <Trash2 className="h-5 w-5" />
            <span className="sr-only">Clear Chat</span>
        </Button>
      </header>

      <main className="flex-1 overflow-y-auto p-4 md:p-6">
        <div className="space-y-4">
          {messages.map((msg, index) => (
             <ChatBubble key={index} message={msg} isSender={msg.senderEmail === user.email} />
          ))}
          <div ref={messagesEndRef} />
        </div>
      </main>

      <footer className="border-t bg-card p-4 md:p-6 sticky bottom-0">
         <form onSubmit={handleSendMessage} className="flex items-center gap-2">
            <Input
              placeholder="Type a message..."
              className="flex-1"
              value={newMessage}
              onChange={handleTyping}
            />
            <Button type="submit">
              <Send className="h-5 w-5" />
              <span className="sr-only">Send</span>
            </Button>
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
    </div>
  );
}
