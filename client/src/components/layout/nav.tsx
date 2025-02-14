import { Link, useLocation } from "wouter";
import { cn } from "@/lib/utils";
import { useAuth } from "@/hooks/use-auth";
import { User as UserIcon } from "lucide-react";

export function Nav() {
  const [location] = useLocation();
  const { user } = useAuth();

  return (
    <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="container flex h-14 items-center">
        <div className="mr-8">
          <Link href="/" className="flex items-center space-x-2">
            <span className="text-2xl font-bold bg-gradient-to-r from-green-400 to-blue-500 bg-clip-text text-transparent">
              Matrix Mingle
            </span>
          </Link>
        </div>
        <nav className="flex items-center space-x-6 text-sm font-medium">
          <Link
            href="/"
            className={cn(
              "transition-colors hover:text-foreground/80",
              location === "/" ? "text-foreground" : "text-foreground/60"
            )}
          >
            Chat
          </Link>
          <Link
            href="/characters"
            className={cn(
              "transition-colors hover:text-foreground/80",
              location === "/characters" ? "text-foreground" : "text-foreground/60"
            )}
          >
            Characters
          </Link>
          {user && (
            <Link
              href="/profile"
              className={cn(
                "transition-colors hover:text-foreground/80 flex items-center gap-2",
                location === "/profile" ? "text-foreground" : "text-foreground/60"
              )}
            >
              <UserIcon className="h-4 w-4" />
              Profile
            </Link>
          )}
        </nav>
      </div>
    </header>
  );
}