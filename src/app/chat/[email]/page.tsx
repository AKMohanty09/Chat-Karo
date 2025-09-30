"use client";

import { useAuth } from "@/components/providers/auth-provider";
import { useRouter, useParams } from "next/navigation";
import { useEffect, useState, useMemo, useRef, useCallback } from "react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ArrowLeft, Send } from "lucide-react";
import { getMessages, sendMessage } from "@/lib/chat-actions";
import type { Message } from "@/lib/types";
import { ChatBubble } from "./chat-bubble";

export default function ChatPage() {
  const { user, loading } = useAuth();
  const router = useRouter();
  const params = useParams();
  const recipientEmail = useMemo(() => decodeURIComponent(params.email as string), [params.email]);
  const [recipientName, setRecipientName] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState("");
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  const fetchMessages = useCallback(async () => {
    if (user) {
      const fetchedMessages = await getMessages(user.email, recipientEmail);
      setMessages(fetchedMessages);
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
    fetchMessages();
    const interval = setInterval(fetchMessages, 2000); // Poll every 2 seconds
    return () => clearInterval(interval);
  }, [fetchMessages]);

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
    }
  };

  const recipientInitial = recipientName ? recipientName.charAt(0).toUpperCase() : "?";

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
                <p className="text-xs text-muted-foreground">Online</p>
             </div>
          </div>
        </div>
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
              onChange={(e) => setNewMessage(e.target.value)}
            />
            <Button type="submit">
              <Send className="h-5 w-5" />
              <span className="sr-only">Send</span>
            </Button>
          </form>
      </footer>
    </div>
  );
}
