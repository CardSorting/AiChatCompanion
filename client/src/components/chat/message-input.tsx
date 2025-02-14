import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Send, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

interface MessageInputProps {
  onSend: (content: string) => void;
  isLoading: boolean;
}

export function MessageInput({ onSend, isLoading }: MessageInputProps) {
  const [content, setContent] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  let typingTimeout: NodeJS.Timeout;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (content.trim() && !isLoading) {
      onSend(content);
      setContent("");
      setIsTyping(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit(e);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setContent(e.target.value);
    setIsTyping(true);

    // Clear existing timeout
    if (typingTimeout) {
      clearTimeout(typingTimeout);
    }

    // Set new timeout
    typingTimeout = setTimeout(() => {
      setIsTyping(false);
    }, 1000);
  };

  // Auto-resize textarea
  useEffect(() => {
    const textarea = document.querySelector('textarea');
    if (textarea) {
      textarea.style.height = 'auto';
      const newHeight = Math.min(textarea.scrollHeight, 200);
      textarea.style.height = newHeight + 'px';
    }

    // Cleanup timeout
    return () => {
      if (typingTimeout) {
        clearTimeout(typingTimeout);
      }
    };
  }, [content]);

  return (
    <div className="space-y-2">
      {isTyping && (
        <div className="text-xs text-muted-foreground animate-fade-in">
          Typing...
        </div>
      )}
      <form onSubmit={handleSubmit} className="flex gap-2 items-end">
        <div className="flex-1 relative">
          <Textarea
            value={content}
            onChange={handleChange}
            onKeyDown={handleKeyDown}
            placeholder="Type your message... (Press Enter to send, Shift + Enter for new line)"
            className={cn(
              "min-h-[44px] max-h-[200px] resize-none transition-all duration-200",
              "focus-visible:ring-1 focus-visible:ring-primary",
              "pr-12" // Make room for character count
            )}
            disabled={isLoading}
          />
          <span className="absolute bottom-2 right-2 text-xs text-muted-foreground">
            {content.length}
          </span>
        </div>
        <Button 
          type="submit" 
          size="icon"
          variant="default"
          disabled={isLoading || !content.trim()}
          className={cn(
            "shrink-0 h-11 w-11",
            "transition-all duration-200",
            "hover:scale-105 active:scale-95",
            isLoading && "cursor-not-allowed"
          )}
        >
          {isLoading ? (
            <Loader2 className="h-5 w-5 animate-spin" />
          ) : (
            <Send className="h-5 w-5" />
          )}
        </Button>
      </form>
    </div>
  );
}