"use client";

import type { Message } from '@/lib/types';
import { cn } from '@/lib/utils';
import { format } from 'date-fns';
import { Check, CheckCheck, Reply, Ban } from 'lucide-react';
import { useAuth } from '@/components/providers/auth-provider';
import { AudioPlayer } from './audio-player';
import { useState, useRef } from 'react';

type ChatBubbleProps = {
  message: Message;
  isSender: boolean;
  recipientName: string;
  onReply: (message: Message) => void;
  onDelete: (message: Message) => void;
};

export function ChatBubble({ message, isSender, recipientName, onReply, onDelete }: ChatBubbleProps) {
  const { user } = useAuth();
  
  // Long press handling
  const longPressTimer = useRef<NodeJS.Timeout>();

  const handleInteractionStart = () => {
    longPressTimer.current = setTimeout(() => {
        onDelete(message);
    }, 4000); // 4000ms for a long press
  };

  const handleInteractionEnd = () => {
    if(longPressTimer.current) clearTimeout(longPressTimer.current);
  };

  const messageStatus = () => {
    if (message.status === 'read') return <CheckCheck className="h-4 w-4 text-chart-2" />;
    if (message.status === 'delivered') return <CheckCheck className="h-4 w-4 text-muted-foreground" />;
    return <Check className="h-4 w-4 text-muted-foreground" />;
  };

  const repliedContentPreview = () => {
    if(!message.replyTo) return null;
    if(message.replyTo.audioUrl) {
      return <p className={cn("text-sm truncate", isSender ? "text-primary-foreground/80" : "text-muted-foreground")}>Audio message</p>
    }
    return <p className={cn("text-sm truncate", isSender ? "text-primary-foreground/80" : "text-muted-foreground")}>{message.replyTo.content}</p>
  }

  const renderMessageContent = () => {
    if(message.deletedForEveryone) {
      return (
          <div className="flex items-center gap-2 italic text-muted-foreground">
              <Ban className="h-4 w-4" />
              <p className="text-sm">This message was deleted</p>
          </div>
      );
    }
    if (message.audioUrl) {
      return (
        <AudioPlayer src={message.audioUrl} isSender={isSender} />
      );
    }
    return <p className="text-sm break-words">{message.content}</p>;
  }

  return (
    <div className={cn("group flex items-end gap-2", isSender ? "justify-end" : "justify-start")}>
        <div className={cn("opacity-0 group-hover:opacity-100 transition-opacity", isSender ? "order-1" : "order-2")}>
            <button onClick={() => onReply(message)} className="p-1 rounded-full hover:bg-accent">
                <Reply className="h-4 w-4" />
            </button>
        </div>
        <div
            onMouseDown={handleInteractionStart}
            onMouseUp={handleInteractionEnd}
            onTouchStart={handleInteractionStart}
            onTouchEnd={handleInteractionEnd}
            className={cn(
            "max-w-xs rounded-lg p-2 md:max-w-md order-1",
            isSender
                ? "bg-primary text-primary-foreground order-2"
                : "bg-muted order-1"
            )}
        >
        {message.replyTo && (
            <div className={cn("border-l-2 pl-2 mb-1", isSender ? "border-primary-foreground/50" : "border-primary")}>
                <p className="font-bold text-sm truncate">
                    {message.replyTo.senderEmail === user?.email ? "You" : recipientName}
                </p>
                {repliedContentPreview()}
            </div>
        )}
        {renderMessageContent()}
        <div className={cn("mt-1 flex items-center gap-2", isSender ? "justify-end" : "justify-start")}>
            <p className={cn("text-xs", isSender ? "text-primary-foreground/70" : "text-muted-foreground")}>
                {format(new Date(message.timestamp), 'h:mm a')}
            </p>
            {isSender && !message.deletedForEveryone && messageStatus()}
        </div>
        </div>
    </div>
  );
}
