import { ScrollArea } from "@/components/ui/scroll-area";
import { useQuery } from "@tanstack/react-query";
import { User } from "@shared/schema";
import { cn } from "@/lib/utils";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { User as UserIcon } from "lucide-react";

interface UserListProps {
  isCollapsed?: boolean;
}

export function UserList({ isCollapsed = false }: UserListProps) {
  // TODO: Replace with actual online users query once implemented
  const { data: users } = useQuery<User[]>({
    queryKey: ["/api/chat-users"],
    queryFn: async () => {
      const res = await fetch("/api/chat-users");
      if (!res.ok) throw new Error("Failed to fetch users");
      return res.json();
    },
  });

  if (!users) return null;

  return (
    <div
      className={cn(
        "hidden md:block h-screen bg-muted/50 border-l transition-all duration-300",
        isCollapsed ? "w-12" : "w-60"
      )}
    >
      <div className="px-3 h-14 border-b flex items-center">
        <h3 className="font-semibold text-sm text-muted-foreground">
          {!isCollapsed && `Members — ${users.length}`}
        </h3>
      </div>
      <ScrollArea className="h-[calc(100%-3.5rem)]">
        <div className="p-2 space-y-2">
          {!isCollapsed && (
            <div className="px-2">
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                Online — {users.filter(u => u.isOnline).length}
              </p>
            </div>
          )}
          {users.map((user) => (
            <div
              key={user.id}
              className="flex items-center gap-2 px-2 py-1.5 rounded-sm hover:bg-accent/50 group"
            >
              <div className="relative">
                <Avatar
                  className="h-8 w-8 ring-1 ring-background"
                  style={{ backgroundColor: user.avatarColor || '#6366f1' }}
                >
                  <AvatarFallback>
                    <UserIcon className="h-4 w-4" />
                  </AvatarFallback>
                </Avatar>
                <div className={cn(
                  "absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full border-2 border-background",
                  user.isOnline ? "bg-green-500" : "bg-gray-400"
                )} />
              </div>
              {!isCollapsed && (
                <div className="min-w-0">
                  <p className="text-sm font-medium truncate">
                    {user.displayName || user.username}
                  </p>
                  <p className="text-xs text-muted-foreground truncate">
                    {user.isOnline ? "Online" : "Offline"}
                  </p>
                </div>
              )}
            </div>
          ))}
        </div>
      </ScrollArea>
    </div>
  );
}
