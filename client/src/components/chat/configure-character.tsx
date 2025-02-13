import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Card, CardHeader, CardContent, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { type ConfigureCharacterRequest, configureCharacterSchema } from "@shared/schema";
import { Loader2, Book, Heart, Target, Users, Sparkles } from "lucide-react";
import generateCharacter from "@/lib/generate-character";
import { useToast } from "@/hooks/use-toast";

interface ConfigureCharacterProps {
  onSubmit: (data: ConfigureCharacterRequest) => void;
  isLoading: boolean;
}

export function ConfigureCharacter({ onSubmit, isLoading }: ConfigureCharacterProps) {
  const [isGenerating, setIsGenerating] = useState(false);
  const { toast } = useToast();

  const form = useForm<ConfigureCharacterRequest>({
    resolver: zodResolver(configureCharacterSchema),
    defaultValues: {
      characterName: "",
      userName: "",
      background: "",
      personality: "",
      goals: "",
      relationships: "",
    },
  });

  const handleFeelingLucky = async () => {
    try {
      setIsGenerating(true);
      const character = await generateCharacter();

      // Update form fields with generated content
      form.setValue("characterName", character.characterName || "");
      form.setValue("background", character.background || "");
      form.setValue("personality", character.personality || "");
      form.setValue("goals", character.goals || "");
      form.setValue("relationships", character.relationships || "");

      toast({
        title: "Character Generated!",
        description: `Meet ${character.characterName}! Feel free to edit any details.`,
      });
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Generation Failed",
        description: "Failed to generate character. Please try again.",
      });
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <Card className="w-full max-w-3xl mx-auto">
      <CardHeader>
        <div className="flex flex-col items-center space-y-4">
          <h2 className="text-2xl font-bold text-center">Character Builder</h2>
          <p className="text-muted-foreground text-center">Create your character's profile</p>
          <Button 
            variant="outline"
            onClick={handleFeelingLucky}
            disabled={isGenerating || isLoading}
            className="w-full sm:w-auto"
          >
            {isGenerating ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin mr-2" />
                Generating...
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4 mr-2" />
                I'm Feeling Lucky
              </>
            )}
          </Button>
        </div>
      </CardHeader>
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
          <CardContent className="space-y-6">
            {/* Basic Information */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="characterName"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Character Name</FormLabel>
                    <FormControl>
                      <Input placeholder="Enter character name..." {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="userName"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Your Name</FormLabel>
                    <FormControl>
                      <Input placeholder="Enter your name..." {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            {/* Character Background */}
            <div className="bg-muted/50 p-4 rounded-lg">
              <div className="flex items-center gap-2 mb-3">
                <div className="p-2 bg-primary/10 rounded-lg">
                  <Book className="h-5 w-5 text-primary" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold">Character Background</h3>
                  <p className="text-sm text-muted-foreground">Describe your character's history and origin</p>
                </div>
              </div>
              <FormField
                control={form.control}
                name="background"
                render={({ field }) => (
                  <FormItem>
                    <FormControl>
                      <Textarea 
                        placeholder="Share your character's backstory, significant events, and experiences that shaped them..." 
                        className="resize-none" 
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            {/* Personality Traits */}
            <div className="bg-muted/50 p-4 rounded-lg">
              <div className="flex items-center gap-2 mb-3">
                <div className="p-2 bg-primary/10 rounded-lg">
                  <Heart className="h-5 w-5 text-primary" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold">Personality Traits</h3>
                  <p className="text-sm text-muted-foreground">Define your character's personality and mannerisms</p>
                </div>
              </div>
              <FormField
                control={form.control}
                name="personality"
                render={({ field }) => (
                  <FormItem>
                    <FormControl>
                      <Textarea 
                        placeholder="Describe your character's personality traits, quirks, beliefs, and how they typically behave..." 
                        className="resize-none" 
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            {/* Goals & Motivations */}
            <div className="bg-muted/50 p-4 rounded-lg">
              <div className="flex items-center gap-2 mb-3">
                <div className="p-2 bg-primary/10 rounded-lg">
                  <Target className="h-5 w-5 text-primary" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold">Goals & Motivations</h3>
                  <p className="text-sm text-muted-foreground">What drives your character?</p>
                </div>
              </div>
              <FormField
                control={form.control}
                name="goals"
                render={({ field }) => (
                  <FormItem>
                    <FormControl>
                      <Textarea 
                        placeholder="List your character's current goals, ambitions, and what motivates them to act..." 
                        className="resize-none" 
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            {/* Relationships */}
            <div className="bg-muted/50 p-4 rounded-lg">
              <div className="flex items-center gap-2 mb-3">
                <div className="p-2 bg-primary/10 rounded-lg">
                  <Users className="h-5 w-5 text-primary" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold">Relationships</h3>
                  <p className="text-sm text-muted-foreground">Key relationships and connections</p>
                </div>
              </div>
              <FormField
                control={form.control}
                name="relationships"
                render={({ field }) => (
                  <FormItem>
                    <FormControl>
                      <Textarea 
                        placeholder="Describe important relationships, allies, rivals, or any significant connections..." 
                        className="resize-none" 
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
          </CardContent>
          <CardFooter>
            <Button type="submit" className="w-full" disabled={isLoading || isGenerating}>
              {isLoading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin mr-2" />
                  Creating Character...
                </>
              ) : (
                "Create Character"
              )}
            </Button>
          </CardFooter>
        </form>
      </Form>
    </Card>
  );
}