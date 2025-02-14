import { type Message } from "@shared/schema";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Bot, User } from "lucide-react";
import { format, isToday, isYesterday } from "date-fns";
import { useAuth } from "@/hooks/use-auth";

interface MessageListProps {
  messages: (Message & { sender?: { username: string; displayName?: string | null; avatarColor?: string | null } })[];
  isLoading: boolean;
  characterName?: string;
}

export function MessageList({ messages, isLoading, characterName }: MessageListProps) {
  const { user } = useAuth();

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
            const showHeader = !isSameSender || index === 0;

            // Get sender information
            const avatarColor = isUser ? 
              (message.sender?.avatarColor || '#6366f1') : 
              undefined;

            const displayName = isUser ? 
              (message.sender?.displayName || message.sender?.username || "Anonymous User") : 
              (characterName || 'Assistant');

            return (
              <div
                key={message.id}
                className={cn(
                  "hover:bg-muted/40 transition-colors",
                  "px-4 py-2",
                  !showHeader && "pt-0.5",
                  isLastInGroup && "pb-4"
                )}
              >
                {showHeader && (
                  <div className="flex items-center gap-2 mb-1">
                    <Avatar 
                      className={cn(
                        "h-6 w-6 shrink-0 select-none", 
                        isUser ? "" : "bg-muted"
                      )}
                      style={isUser ? { backgroundColor: avatarColor } : undefined}
                    >
                      <AvatarFallback>
                        {isUser ? (
                          <User className="h-4 w-4" />
                        ) : (
                          <Bot className="h-4 w-4" />
                        )}
                      </AvatarFallback>
                    </Avatar>
                    <span className={cn(
                      "text-sm font-semibold",
                      isUser ? "text-primary" : "text-foreground"
                    )}>
                      {displayName}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      {format(new Date(message.timestamp), "h:mm a")}
                    </span>
                  </div>
                )}
                <div 
                  className={cn(
                    "pl-8",
                    showHeader ? "mt-1" : "mt-0.5"
                  )}
                >
                  <div
                    className={cn(
                      "text-sm break-words",
                      "rounded-md",
                      showHeader ? "" : "animate-in fade-in slide-in-from-bottom-1"
                    )}
                  >
                    <p className="whitespace-pre-wrap">{message.content}</p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );
}