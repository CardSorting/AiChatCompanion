import { useQuery } from "@tanstack/react-query";
import { MessageList } from "@/components/chat/message-list";
import { MessageInput } from "@/components/chat/message-input";
import { Card } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { Message, Config } from "@shared/schema";
import { useEffect, useRef } from "react";
import { useLocation } from "wouter";
import { useMutation } from "@tanstack/react-query";

interface ChatProps {
  params: {
    id: string;
  }
}

export default function Chat({ params }: ChatProps) {
  const { toast } = useToast();
  const chatContainerRef = useRef<HTMLDivElement>(null);
  const [_, setLocation] = useLocation();

  const { data: messages, isLoading: messagesLoading } = useQuery<Message[]>({ 
    queryKey: ["/api/messages"],
    staleTime: 0,
  });

  const { data: config, isLoading: configLoading } = useQuery<null | Config>({
    queryKey: ["/api/config", params.id],
    staleTime: 0,
  });

  const messageMutation = useMutation({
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
    messageMutation.mutate(content);
  };

  useEffect(() => {
    if (chatContainerRef.current) {
      chatContainerRef.current.scrollTop = chatContainerRef.current.scrollHeight;
    }
  }, [messages]);

  if (configLoading || messagesLoading) {
    return (
      <div className="min-h-screen bg-background p-4 md:p-8 flex items-center justify-center">
        <Card className="w-full max-w-md p-8">
          <div className="text-center text-muted-foreground">Loading...</div>
        </Card>
      </div>
    );
  }

  if (!config) {
    setLocation("/characters");
    return null;
  }

  return (
    <div className="bg-background p-4 md:p-8">
      <Card className="mx-auto max-w-4xl h-[calc(100vh-8rem)]">
        <div className="flex flex-col h-full">
          <div className="p-4 border-b">
            <div className="flex justify-between items-center">
              <div>
                <h2 className="text-lg font-semibold">{config.characterName}</h2>
                <p className="text-sm text-muted-foreground">Chatting with {config.userName}</p>
              </div>
              <button
                onClick={() => setLocation("/characters")}
                className="text-sm text-muted-foreground hover:text-foreground"
              >
                Change Character
              </button>
            </div>
          </div>
          <div className="flex-1 overflow-y-auto p-4" ref={chatContainerRef}>
            <MessageList 
              messages={messages || []} 
              isLoading={messagesLoading}
            />
          </div>
          <div className="p-4 border-t">
            <MessageInput 
              onSend={handleSend}
              isLoading={messageMutation.isPending}
            />
          </div>
        </div>
      </Card>
    </div>
  );
}