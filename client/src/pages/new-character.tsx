import { ConfigureCharacter } from "@/components/chat/configure-character";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { ConfigureCharacterRequest } from "@shared/schema";
import { useMutation } from "@tanstack/react-query";
import { useLocation } from "wouter";

export default function NewCharacter() {
  const { toast } = useToast();
  const [_, setLocation] = useLocation();

  const configMutation = useMutation({
    mutationFn: async (data: ConfigureCharacterRequest) => {
      try {
        const res = await apiRequest("POST", "/api/characters", data);
        if (!res.ok) {
          const errorData = await res.json();
          throw new Error(errorData.message || 'Failed to create character');
        }
        return res.json();
      } catch (error) {
        console.error('Character creation error:', error);
        throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/characters"] });
      setLocation("/characters");
      toast({
        title: "Character created",
        description: "You can now start chatting!",
      });
    },
    onError: (error: Error) => {
      console.error('Mutation error:', error);
      toast({
        variant: "destructive",
        title: "Error",
        description: error.message || "Failed to create character",
      });
    },
  });

  return (
    <div className="min-h-screen bg-background p-4 md:p-8">
      <div className="container max-w-4xl mx-auto space-y-8">
        <div className="text-center">
          <h1 className="text-3xl font-bold mb-2">Create Your Character</h1>
          <p className="text-muted-foreground">Design a unique character for your conversation</p>
        </div>

        <ConfigureCharacter 
          onSubmit={(data) => configMutation.mutate(data)}
          isLoading={configMutation.isPending}
        />
      </div>
    </div>
  );
}