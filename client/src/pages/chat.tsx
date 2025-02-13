import { useQuery, useMutation } from "@tanstack/react-query";
import { MessageList } from "@/components/chat/message-list";
import { MessageInput } from "@/components/chat/message-input";
import { ConfigureCharacter } from "@/components/chat/configure-character";
import { Card } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { Message, ConfigureCharacterRequest } from "@shared/schema";
import { useEffect, useRef } from "react";

export default function Chat() {
  const { toast } = useToast();
  const chatContainerRef = useRef<HTMLDivElement>(null);

  const { data: messages, isLoading: messagesLoading } = useQuery<Message[]>({ 
    queryKey: ["/api/messages"]
  });

  const { data: config, isLoading: configLoading } = useQuery<null | any>({
    queryKey: ["/api/config"]
  });

  const configMutation = useMutation({
    mutationFn: async (data: ConfigureCharacterRequest) => {
      const res = await apiRequest("POST", "/api/config", data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/config"] });
      toast({
        title: "Configuration saved",
        description: "You can now start chatting!",
      });
    },
    onError: () => {
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to save configuration",
      });
    },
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

  const handleConfigSubmit = (data: ConfigureCharacterRequest) => {
    configMutation.mutate(data);
  };

  // Auto-scroll to bottom when new messages arrive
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
    return (
      <div className="min-h-screen bg-background p-4 md:p-8 flex items-center justify-center">
        <ConfigureCharacter 
          onSubmit={handleConfigSubmit}
          isLoading={configMutation.isPending}
        />
      </div>
    );
  }

  return (
    <div className="bg-background p-4 md:p-8">
      <Card className="mx-auto max-w-4xl h-[calc(100vh-8rem)]"> {/* Adjusted height to account for nav */}
        <div className="flex flex-col h-full">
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