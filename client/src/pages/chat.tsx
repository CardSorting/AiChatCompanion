import { useQuery, useMutation } from "@tanstack/react-query";
import { MessageList } from "@/components/chat/message-list";
import { MessageInput } from "@/components/chat/message-input";
import { Card } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { Message } from "@shared/schema";
import { useEffect, useRef } from "react";

export default function Chat() {
  const { toast } = useToast();
  const chatContainerRef = useRef<HTMLDivElement>(null);

  const { data: messages, isLoading } = useQuery<Message[]>({ 
    queryKey: ["/api/messages"]
  });

  const mutation = useMutation({
    mutationFn: async (content: string) => {
      const res = await apiRequest("POST", "/api/messages", { content });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/messages"] });
    },
    onError: () => {
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to send message",
      });
    },
  });

  const handleSend = (content: string) => {
    mutation.mutate(content);
  };

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    if (chatContainerRef.current) {
      chatContainerRef.current.scrollTop = chatContainerRef.current.scrollHeight;
    }
  }, [messages]);

  return (
    <div className="min-h-screen bg-background p-4 md:p-8">
      <Card className="mx-auto max-w-4xl h-[calc(100vh-4rem)]">
        <div className="flex flex-col h-full">
          <div className="flex-1 overflow-y-auto p-4" ref={chatContainerRef}>
            <MessageList 
              messages={messages || []} 
              isLoading={isLoading}
            />
          </div>
          <div className="p-4 border-t">
            <MessageInput 
              onSend={handleSend}
              isLoading={mutation.isPending}
            />
          </div>
        </div>
      </Card>
    </div>
  );
}