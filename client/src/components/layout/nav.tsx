import { Link, useLocation } from "wouter";
import { cn } from "@/lib/utils";

export function Nav() {
  const [location] = useLocation();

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
          <Link href="/">
            <a className={cn(
              "transition-colors hover:text-foreground/80",
              location === "/" ? "text-foreground" : "text-foreground/60"
            )}>
              Chat
            </a>
          </Link>
          <Link href="/characters">
            <a className={cn(
              "transition-colors hover:text-foreground/80",
              location === "/characters" ? "text-foreground" : "text-foreground/60"
            )}>
              Characters
            </a>
          </Link>
        </nav>
      </div>
    </header>
  );
}