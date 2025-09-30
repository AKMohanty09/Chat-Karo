"use client";

import type { Message } from '@/lib/types';
import { cn } from '@/lib/utils';
import { format } from 'date-fns';
import { Check, CheckCheck } from 'lucide-react';

type ChatBubbleProps = {
  message: Message;
  isSender: boolean;
};

export function ChatBubble({ message, isSender }: ChatBubbleProps) {
  const messageStatus = () => {
    if (message.status === 'read') return <CheckCheck className="h-4 w-4 text-chart-2" />;
    if (message.status === 'delivered') return <CheckCheck className="h-4 w-4 text-muted-foreground" />;
    return <Check className="h-4 w-4 text-muted-foreground" />;
  };

  return (
    <div className={cn("flex items-end gap-2", isSender ? "justify-end" : "justify-start")}>
      <div
        className={cn(
          "max-w-xs rounded-lg p-3 md:max-w-md",
          isSender
            ? "bg-primary text-primary-foreground"
            : "bg-muted"
        )}
      >
        <p className="text-sm">{message.content}</p>
        <div className={cn("mt-1 flex items-center gap-2", isSender ? "justify-end" : "justify-start")}>
            <p className={cn("text-xs", isSender ? "text-primary-foreground/70" : "text-muted-foreground")}>
                {format(new Date(message.timestamp), 'h:mm a')}
            </p>
            {isSender && messageStatus()}
        </div>
      </div>
    </div>
  );
}
