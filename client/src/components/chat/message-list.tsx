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
          <Skeleton key={i} className="h-20 w-full" />
        ))}
      </div>
    );
  }

  if (messages.length === 0) {
    return (
      <div className="flex items-center justify-center h-full text-muted-foreground">
        No messages yet. Start a conversation!
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {messages.map((message) => {
        const isUser = message.role === "user";
        return (
          <div
            key={message.id}
            className={cn(
              "flex gap-3",
              isUser ? "flex-row-reverse" : "flex-row"
            )}
          >
            <Avatar className={cn("h-8 w-8", isUser ? "bg-primary" : "bg-muted")}>
              <AvatarFallback>
                {isUser ? (
                  <User className="h-4 w-4" />
                ) : (
                  <Bot className="h-4 w-4" />
                )}
              </AvatarFallback>
            </Avatar>
            <div className={cn("flex flex-col max-w-[80%] gap-1")}>
              <div
                className={cn(
                  "rounded-lg px-4 py-2 text-sm",
                  isUser
                    ? "bg-primary text-primary-foreground ml-auto"
                    : "bg-muted"
                )}
              >
                <p className="whitespace-pre-wrap">{message.content}</p>
              </div>
              <span 
                className={cn(
                  "text-xs text-muted-foreground",
                  isUser ? "text-right" : "text-left"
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