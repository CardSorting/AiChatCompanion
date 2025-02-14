import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useAuth } from "@/hooks/use-auth";
import { apiRequest, queryClient } from "@/lib/queryClient";
import {
  ChevronLeft,
  ChevronRight,
  MessageSquare,
  Clock,
  Menu,
  User as UserIcon,
  PlusCircle,
  Hash
} from "lucide-react";
import {
  Sheet,
  SheetContent,
  SheetTrigger,
  SheetTitle,
} from "@/components/ui/sheet";
import { cn } from "@/lib/utils";
import { format } from "date-fns";
import type { Character, ChatSession } from "@shared/schema";
import { useToast } from "@/hooks/use-toast";

interface ChatSidebarProps {
  currentCharacterId?: number;
}

export function ChatSidebar({ currentCharacterId }: ChatSidebarProps) {
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [_, setLocation] = useLocation();
  const { user } = useAuth();
  const { toast } = useToast();

  const { data: sessions } = useQuery<(ChatSession & { character: Character })[]>({
    queryKey: ["/api/chat-sessions", user?.id],
    enabled: !!user,
  });

  const newChatMutation = useMutation({
    mutationFn: async (characterId: number) => {
      const res = await apiRequest("POST", `/api/characters/${characterId}/new-chat`);
      if (!res.ok) {
        throw new Error('Failed to create new chat session');
      }
      return res.json();
    },
    onSuccess: (_, characterId) => {
      queryClient.invalidateQueries({ queryKey: ["/api/messages", characterId] });
      queryClient.invalidateQueries({ queryKey: ["/api/chat-sessions", user?.id] });
      queryClient.refetchQueries({ queryKey: ["/api/messages", characterId] });
    },
    onError: () => {
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to create new chat session",
      });
    },
  });

  const toggleSidebar = () => {
    setIsCollapsed(!isCollapsed);
  };

  const handleNewChat = () => {
    if (currentCharacterId) {
      newChatMutation.mutate(currentCharacterId);
    } else {
      setLocation("/characters");
    }
  };

  const SidebarContent = () => (
    <div className="space-y-0.5">
      <Button
        variant="ghost"
        className="w-full justify-start gap-2 h-10 rounded-sm px-2 hover:bg-accent"
        onClick={handleNewChat}
      >
        {currentCharacterId ? (
          <>
            <PlusCircle className="h-4 w-4" />
            <span className="truncate">New Chat</span>
          </>
        ) : (
          <>
            <Hash className="h-4 w-4" />
            <span className="truncate">Choose Character</span>
          </>
        )}
      </Button>

      <div className="mt-4">
        {Array.isArray(sessions) && sessions.length > 0 && (
          <div className="px-2 mb-2">
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
              Active Chats
            </p>
          </div>
        )}

        <div className="space-y-0.5">
          {Array.isArray(sessions) && sessions.map((session) => (
            <Button
              key={session.id}
              variant={currentCharacterId === session.characterId ? "secondary" : "ghost"}
              className="w-full justify-start px-2 py-1.5 h-auto rounded-sm group relative"
              onClick={() => setLocation(`/chat/${session.characterId}`)}
            >
              <div className="flex items-center gap-2 min-w-0">
                <div className="relative flex-shrink-0">
                  <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center">
                    <MessageSquare className="h-4 w-4 text-primary" />
                  </div>
                  <div className="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full border-2 border-background bg-green-500" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-medium truncate">
                      {session.character.characterName}
                    </span>
                  </div>
                  <div className="flex items-center gap-1 text-xs text-muted-foreground">
                    <Clock className="h-3 w-3" />
                    <span className="truncate">
                      {format(new Date(session.lastMessageTimestamp), "h:mm a")}
                    </span>
                  </div>
                </div>
              </div>
            </Button>
          ))}
        </div>
      </div>
    </div>
  );

  return (
    <>
      <Sheet>
        <SheetTrigger asChild>
          <Button variant="ghost" size="icon" className="md:hidden">
            <Menu className="h-5 w-5" />
          </Button>
        </SheetTrigger>
        <SheetContent side="left" className="p-0 w-80">
          <SheetTitle className="px-4 py-3 text-lg font-semibold border-b">
            Chat History
          </SheetTitle>
          <ScrollArea className="h-[calc(100%-4rem)] px-2">
            <SidebarContent />
          </ScrollArea>
        </SheetContent>
      </Sheet>

      <div
        className={cn(
          "hidden md:block h-screen bg-muted/50 border-r transition-all duration-300",
          isCollapsed ? "w-12" : "w-80"
        )}
      >
        <div className="flex items-center justify-between p-2 h-14 border-b">
          {!isCollapsed && <span className="text-sm font-semibold px-2">Chat History</span>}
          <Button
            variant="ghost"
            size="icon"
            className={cn("h-8 w-8 rounded-sm", isCollapsed && "mx-auto")}
            onClick={toggleSidebar}
          >
            {isCollapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
          </Button>
        </div>

        {!isCollapsed && (
          <ScrollArea className="h-[calc(100%-3.5rem)] px-2">
            <SidebarContent />
          </ScrollArea>
        )}
      </div>
    </>
  );
}