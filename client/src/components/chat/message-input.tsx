import { useState, useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Send, Loader2, Mic, Square } from "lucide-react";
import { cn } from "@/lib/utils";
import { useSystemAudio } from "@/hooks/use-system-audio";

interface MessageInputProps {
  onSend: (content: string) => void;
  isLoading: boolean;
}

export function MessageInput({ onSend, isLoading }: MessageInputProps) {
  const [content, setContent] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const typingTimeoutRef = useRef<NodeJS.Timeout>();
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const {
    isRecording,
    audioData,
    transcription,
    error,
    startRecording,
    stopRecording,
    transcribeAudio,
  } = useSystemAudio();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (content.trim() && !isLoading) {
      onSend(content);
      setContent("");
      setIsTyping(false);

      // Reset textarea height
      if (textareaRef.current) {
        textareaRef.current.style.height = 'auto';
      }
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
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }

    // Set new timeout
    typingTimeoutRef.current = setTimeout(() => {
      setIsTyping(false);
    }, 1000);
  };

  const handleRecordingComplete = async () => {
    if (audioData) {
      await transcribeAudio();
    }
  };

  // Handle transcription updates
  useEffect(() => {
    if (transcription) {
      // Set the content directly to the transcription, maintaining the textarea's controlled state
      setContent(transcription);

      // Reset the transcription in the audio hook
      const textArea = textareaRef.current;
      if (textArea) {
        textArea.focus();
        textArea.style.height = 'auto';
        const newHeight = Math.min(textArea.scrollHeight, 200);
        textArea.style.height = newHeight + 'px';
      }
    }
  }, [transcription]);

  // Auto-resize textarea
  useEffect(() => {
    const textarea = textareaRef.current;
    if (textarea) {
      textarea.style.height = 'auto';
      const newHeight = Math.min(textarea.scrollHeight, 200);
      textarea.style.height = newHeight + 'px';
    }

    // Cleanup timeout
    return () => {
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }
    };
  }, [content]);

  return (
    <div className="space-y-2 max-w-screen-lg mx-auto">
      {error && (
        <div className="text-xs text-destructive px-2">
          {error}
        </div>
      )}
      {isTyping && (
        <div className="text-xs text-muted-foreground animate-fade-in px-2">
          Typing...
        </div>
      )}
      <form onSubmit={handleSubmit} className="flex gap-2 items-end px-2">
        <div className="flex-1 relative">
          <Textarea
            ref={textareaRef}
            value={content}
            onChange={handleChange}
            onKeyDown={handleKeyDown}
            placeholder="Type your message... (Press Enter to send, Shift + Enter for new line)"
            className={cn(
              "min-h-[44px] max-h-[200px] resize-none transition-all duration-200",
              "focus-visible:ring-1 focus-visible:ring-primary",
              "pr-12",
              "text-base md:text-sm",
              isRecording && "border-red-500"
            )}
            disabled={isLoading}
          />
          <span className="absolute bottom-2 right-2 text-xs text-muted-foreground">
            {content.length}
          </span>
        </div>
        <Button
          type="button"
          size="icon"
          variant={isRecording ? "destructive" : "outline"}
          onClick={isRecording ? () => { stopRecording(); handleRecordingComplete(); } : startRecording}
          disabled={isLoading}
          className={cn(
            "shrink-0 h-11 w-11",
            "transition-all duration-200",
            "hover:scale-105 active:scale-95",
            isLoading && "cursor-not-allowed"
          )}
        >
          {isRecording ? (
            <Square className="h-5 w-5" />
          ) : (
            <Mic className="h-5 w-5" />
          )}
        </Button>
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