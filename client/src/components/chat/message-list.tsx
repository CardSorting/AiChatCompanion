import { type Message } from "@shared/schema";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Bot, User } from "lucide-react";
import { format } from "date-fns";

interface MessageListProps {
  messages: Message[];
  isLoading: boolean;
}

export function MessageList({ messages, isLoading }: MessageListProps) {
  if (isLoading) {
    return (
      <div className="space-y-4">
        {[...Array(3)].map((_, i) => (
          <div key={i} className="flex items-start gap-3 animate-pulse">
            <Skeleton className="h-8 w-8 rounded-full" />
            <div className="space-y-2 flex-1">
              <Skeleton className="h-16 w-[60%]" />
              <Skeleton className="h-4 w-20" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (messages.length === 0) {
    return (
      <div className="flex items-center justify-center h-full text-muted-foreground">
        <p>No messages yet. Start a conversation!</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-4">
      {messages.map((message) => {
        const isUser = message.role === "user";
        return (
          <div
            key={message.id}
            className={cn(
              "group flex gap-3 transition-opacity",
              isUser ? "flex-row-reverse" : "flex-row"
            )}
          >
            <Avatar 
              className={cn(
                "h-8 w-8 shrink-0 select-none", 
                isUser ? "bg-primary" : "bg-muted"
              )}
            >
              <AvatarFallback>
                {isUser ? (
                  <User className="h-4 w-4" />
                ) : (
                  <Bot className="h-4 w-4" />
                )}
              </AvatarFallback>
            </Avatar>
            <div className={cn("flex flex-col gap-1 min-w-0", isUser && "items-end")}>
              <div
                className={cn(
                  "rounded-lg px-4 py-2 text-sm max-w-[80%] break-words",
                  isUser
                    ? "bg-primary text-primary-foreground"
                    : "bg-muted"
                )}
              >
                <p className="whitespace-pre-wrap">{message.content}</p>
              </div>
              <span 
                className={cn(
                  "text-xs text-muted-foreground px-1",
                  "opacity-0 group-hover:opacity-100 transition-opacity"
                )}
              >
                {format(new Date(message.timestamp), "h:mm a")}
              </span>
            </div>
          </div>
        );
      })}
    </div>
  );
}