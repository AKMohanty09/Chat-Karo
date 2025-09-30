"use client";

import { useAuth } from "@/components/providers/auth-provider";
import { useRouter, useParams } from "next/navigation";
import { useEffect, useState, useMemo } from "react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardFooter } from "@/components/ui/card";
import { ArrowLeft, Send } from "lucide-react";

export default function ChatPage() {
  const { user, loading } = useAuth();
  const router = useRouter();
  const params = useParams();
  const recipientEmail = useMemo(() => decodeURIComponent(params.email as string), [params.email]);
  const [recipientName, setRecipientName] = useState("");

  useEffect(() => {
    if (!loading && !user) {
      router.push("/login");
    }
  }, [user, loading, router]);
  
  // This is a placeholder. In a real app you'd fetch user details
  useEffect(() => {
    if(recipientEmail) {
        // Typically you'd fetch the user's name from your backend
        // For now, we'll derive a name from the email
        const namePart = recipientEmail.split('@')[0];
        const capitalizedName = namePart.charAt(0).toUpperCase() + namePart.slice(1);
        setRecipientName(capitalizedName);
    }
  }, [recipientEmail]);


  if (loading || !user) {
    return <div>Loading...</div>;
  }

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
        <div className="space-y-6">
          {/* Placeholder for chat messages */}
          <p className="text-center text-muted-foreground">No messages yet. Start the conversation!</p>
        </div>
      </main>

      <footer className="border-t bg-card p-4 md:p-6 sticky bottom-0">
         <div className="flex items-center gap-2">
            <Input
              placeholder="Type a message..."
              className="flex-1"
            />
            <Button>
              <Send className="h-5 w-5" />
              <span className="sr-only">Send</span>
            </Button>
          </div>
      </footer>
    </div>
  );
}
