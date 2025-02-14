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
  }, {} as Record<string, typeof messages>);

  return (
    <div className="space-y-6 pb-4">
      {Object.entries(groupedMessages).map(([date, dateMessages]) => (
        <div key={date} className="space-y-2">
          <div className="sticky top-2 z-10 flex justify-center">
            <div className="px-2 py-1 rounded bg-accent/80 backdrop-blur-sm">
              <span className="text-xs font-medium text-accent-foreground">
                {date}
              </span>
            </div>
          </div>

          {dateMessages.map((message, index) => {
            const isUser = message.role === "user";
            const prevMessage = dateMessages[index - 1];
            const nextMessage = dateMessages[index + 1];
            const isSameSender = prevMessage && prevMessage.role === message.role;
            const isLastInGroup = !nextMessage || nextMessage.role !== message.role;
            const showHeader = !isSameSender;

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
                  "group px-4 py-0.5 hover:bg-accent/5 relative transition-colors duration-200",
                  !showHeader && "mt-0.5",
                )}
                data-message-id={message.id}
              >
                <div className="flex items-start gap-4 relative">
                  <div className={cn(
                    "w-10 flex-shrink-0",
                    !showHeader && "invisible"
                  )}>
                    <Avatar 
                      className={cn(
                        "h-10 w-10 ring-1 ring-background transition-transform duration-200",
                        isUser ? "" : "bg-primary/10"
                      )}
                      style={isUser ? { backgroundColor: avatarColor } : undefined}
                    >
                      <AvatarFallback>
                        {isUser ? (
                          <User className="h-5 w-5" />
                        ) : (
                          <Bot className="h-5 w-5 text-primary" />
                        )}
                      </AvatarFallback>
                    </Avatar>
                  </div>

                  <div className="flex-1 min-w-0">
                    {showHeader && (
                      <div className="flex items-center gap-2 mb-1">
                        <span className={cn(
                          "text-sm font-medium",
                          isUser ? "text-primary" : ""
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
                        "text-sm text-foreground/90 break-words leading-relaxed",
                        !showHeader && "hover:before:content-[attr(data-time)] hover:before:absolute hover:before:left-14 hover:before:top-0 hover:before:text-xs hover:before:text-muted-foreground hover:before:opacity-0 group-hover:before:opacity-100 hover:before:transition-opacity"
                      )}
                      data-time={format(new Date(message.timestamp), "h:mm a")}
                    >
                      <p className="whitespace-pre-wrap">{message.content}</p>
                    </div>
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