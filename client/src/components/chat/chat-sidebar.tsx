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
  PlusCircle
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
      // Invalidate queries to refresh the data
      queryClient.invalidateQueries({ queryKey: ["/api/messages", characterId] });
      queryClient.invalidateQueries({ queryKey: ["/api/chat-sessions", user?.id] });
      // Reload the current chat page to show the new empty chat
      window.location.reload();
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
    <div className="space-y-2">
      <Button
        variant="outline"
        className="w-full justify-start gap-2"
        onClick={handleNewChat}
      >
        {currentCharacterId ? (
          <>
            <PlusCircle className="h-4 w-4" />
            New Chat with Current Character
          </>
        ) : (
          <>
            <UserIcon className="h-4 w-4" />
            Choose Character
          </>
        )}
      </Button>

      {Array.isArray(sessions) && sessions.map((session) => (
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
  );

  // Mobile Drawer
  const MobileDrawer = () => (
    <Sheet>
      <SheetTrigger asChild>
        <Button variant="ghost" size="icon" className="md:hidden">
          <Menu className="h-5 w-5" />
        </Button>
      </SheetTrigger>
      <SheetContent side="left" className="p-0">
        <SheetTitle className="px-4 py-3 text-lg font-semibold border-b">
          Chat History
        </SheetTitle>
        <ScrollArea className="h-[calc(100%-4rem)] px-2">
          <SidebarContent />
        </ScrollArea>
      </SheetContent>
    </Sheet>
  );

  // Desktop Sidebar
  const DesktopSidebar = () => (
    <div
      className={cn(
        "hidden md:block h-[calc(100vh-2rem)] bg-background border-r transition-all duration-300",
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
          <SidebarContent />
        </ScrollArea>
      )}
    </div>
  );

  return (
    <>
      <MobileDrawer />
      <DesktopSidebar />
    </>
  );
}