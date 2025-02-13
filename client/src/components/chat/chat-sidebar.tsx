import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link, useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { 
  ChevronLeft, 
  ChevronRight, 
  MessageSquare, 
  Clock,
  User as UserIcon 
} from "lucide-react";
import { cn } from "@/lib/utils";
import { format } from "date-fns";
import type { Character, ChatSession } from "@shared/schema";

interface ChatSidebarProps {
  currentCharacterId?: number;
}

export function ChatSidebar({ currentCharacterId }: ChatSidebarProps) {
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [_, setLocation] = useLocation();

  const { data: chatSessions } = useQuery<(ChatSession & { character: Character })[]>({
    queryKey: ["/api/chat-sessions"],
    queryFn: () => fetch("/api/chat-sessions").then(res => res.json()),
  });

  const toggleSidebar = () => {
    setIsCollapsed(!isCollapsed);
  };

  return (
    <div
      className={cn(
        "h-[calc(100vh-2rem)] bg-background border-r transition-all duration-300",
        isCollapsed ? "w-12" : "w-64"
      )}
    >
      <div className="flex items-center justify-between p-2 border-b">
        {!isCollapsed && <span className="text-sm font-semibold">Chat History</span>}
        <Button 
          variant="ghost" 
          size="icon"
          className={cn("h-8 w-8", isCollapsed && "mx-auto")}
          onClick={toggleSidebar}
        >
          {isCollapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
        </Button>
      </div>
      
      {!isCollapsed && (
        <ScrollArea className="h-[calc(100%-3rem)] p-2">
          <div className="space-y-2">
            <Button
              variant="outline"
              className="w-full justify-start gap-2"
              onClick={() => setLocation("/characters")}
            >
              <UserIcon className="h-4 w-4" />
              New Chat
            </Button>
            
            {chatSessions?.map((session) => (
              <Button
                key={session.id}
                variant={currentCharacterId === session.characterId ? "secondary" : "ghost"}
                className="w-full justify-start p-2 h-auto"
                onClick={() => setLocation(`/chat/${session.characterId}`)}
              >
                <div className="flex flex-col items-start gap-1 text-left">
                  <div className="flex items-center gap-2">
                    <MessageSquare className="h-4 w-4" />
                    <span className="font-medium truncate">
                      {session.character.characterName}
                    </span>
                  </div>
                  <div className="flex items-center gap-1 text-xs text-muted-foreground">
                    <Clock className="h-3 w-3" />
                    <span>
                      {format(new Date(session.lastMessageTimestamp), "MMM d, h:mm a")}
                    </span>
                  </div>
                </div>
              </Button>
            ))}
          </div>
        </ScrollArea>
      )}
    </div>
  );
}
