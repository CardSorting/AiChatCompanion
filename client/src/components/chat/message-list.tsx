import { type Message } from "@shared/schema";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Bot, User } from "lucide-react";
import { format, isToday, isYesterday } from "date-fns";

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
              <Skeleton className="h-16 w-[60%] md:w-[40%]" />
              <Skeleton className="h-4 w-20" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (!messages?.length) {
    return (
      <div className="flex items-center justify-center h-full text-muted-foreground">
        <p>No messages yet. Start a conversation!</p>
      </div>
    );
  }

  // Group messages by date
  const groupedMessages = messages.reduce((groups, message) => {
    const date = new Date(message.timestamp);
    let dateString = '';

    if (isToday(date)) {
      dateString = 'Today';
    } else if (isYesterday(date)) {
      dateString = 'Yesterday';
    } else {
      dateString = format(date, 'MMMM d, yyyy');
    }

    if (!groups[dateString]) {
      groups[dateString] = [];
    }
    groups[dateString].push(message);
    return groups;
  }, {} as Record<string, Message[]>);

  return (
    <div className="space-y-8 pb-4">
      {Object.entries(groupedMessages).map(([date, dateMessages]) => (
        <div key={date} className="space-y-6">
          <div className="sticky top-2 z-10 flex justify-center">
            <span className="px-3 py-1 text-xs bg-muted rounded-full text-muted-foreground">
              {date}
            </span>
          </div>

          {dateMessages.map((message, index) => {
            const isUser = message.role === "user";
            const prevMessage = dateMessages[index - 1];
            const nextMessage = dateMessages[index + 1];
            const isSameSender = prevMessage && prevMessage.role === message.role;
            const isLastInGroup = !nextMessage || nextMessage.role !== message.role;

            return (
              <div
                key={message.id}
                className={cn(
                  "group flex gap-3 transition-all duration-300",
                  "animate-in slide-in-from-bottom-2",
                  isUser ? "flex-row-reverse" : "flex-row",
                  "px-2 md:px-0"
                )}
              >
                {(!isSameSender || isLastInGroup) && (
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
                )}
                <div 
                  className={cn(
                    "flex flex-col gap-1 min-w-0",
                    isUser && "items-end",
                    isSameSender && !isLastInGroup && "ml-11"
                  )}
                >
                  <div
                    className={cn(
                      "rounded-lg px-4 py-2 text-sm max-w-[85%] md:max-w-[75%] break-words",
                      "transition-all duration-200",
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
                      "opacity-0 group-hover:opacity-100 transition-opacity duration-200"
                    )}
                  >
                    {format(new Date(message.timestamp), "h:mm a")}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );
}