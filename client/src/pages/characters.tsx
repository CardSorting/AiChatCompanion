import { useInfiniteQuery } from "@tanstack/react-query";
import { type Character } from "@shared/schema";
import { CharacterCard } from "@/components/characters/character-card";
import { Button } from "@/components/ui/button";
import { useLocation } from "wouter";
import { Wand2, Loader2 } from "lucide-react";
import { useInView } from "react-intersection-observer";
import { useEffect } from "react";
import { PageSEO } from "@/components/seo/page-seo";
import { generateCharacterListSchema } from "@/lib/schema-generator";

interface PaginatedResponse {
  characters: Character[];
  hasMore: boolean;
  total: number;
}

export default function Characters() {
  const [_, setLocation] = useLocation();
  const { ref, inView } = useInView();

  const {
    data,
    isLoading,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage
  } = useInfiniteQuery<PaginatedResponse>({
    queryKey: ["/api/characters"],
    initialPageParam: 1,
    queryFn: async ({ pageParam = 1 }) => {
      const response = await fetch(`/api/characters?page=${pageParam}&limit=9`);
      if (!response.ok) {
        throw new Error('Failed to fetch characters');
      }
      return response.json();
    },
    getNextPageParam: (lastPage, allPages) => {
      return lastPage.hasMore ? allPages.length + 1 : undefined;
    },
  });

  useEffect(() => {
    if (inView && hasNextPage) {
      fetchNextPage();
    }
  }, [inView, hasNextPage, fetchNextPage]);

  const allCharacters = data?.pages.flatMap(page => page.characters) ?? [];

  if (isLoading) {
    return (
      <div className="container py-8">
        <div className="text-center text-muted-foreground">
          <div className="animate-pulse space-y-4">
            <div className="h-8 w-48 bg-muted rounded mx-auto" />
            <div className="h-4 w-64 bg-muted rounded mx-auto" />
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mt-8">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-96 bg-muted rounded" />
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <>
      <PageSEO
        title="AI Characters | Interactive Chat Experience"
        description="Explore our diverse collection of AI characters. Each with unique personalities, backgrounds, and stories. Start an engaging conversation today!"
        type="website"
        schema={generateCharacterListSchema(allCharacters)}
      />
      <div className="container py-8 space-y-8">
        <div className="text-center space-y-4">
          <h1 className="text-4xl font-bold">Choose Your Character</h1>
          <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
            Embark on unique conversations with these extraordinary characters, each with their own fascinating story to tell
          </p>
          <div className="flex items-center justify-center gap-4">
            <Button onClick={() => setLocation("/characters/new")}>
              <Wand2 className="h-4 w-4 mr-2" />
              Create Custom Character
            </Button>
          </div>
        </div>

        <div 
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
          role="list"
          aria-label="AI Characters"
        >
          {allCharacters.map((character) => (
            <div key={character.id} role="listitem">
              <CharacterCard character={character} />
            </div>
          ))}
        </div>

        <div ref={ref} className="flex justify-center py-8">
          {isFetchingNextPage ? (
            <div className="flex items-center gap-2">
              <Loader2 className="h-4 w-4 animate-spin" />
              Loading more characters...
            </div>
          ) : hasNextPage ? (
            <p className="text-sm text-muted-foreground">Scroll for more characters</p>
          ) : allCharacters.length > 0 ? (
            <p className="text-sm text-muted-foreground">No more characters to load</p>
          ) : null}
        </div>

        <div className="text-center text-sm text-muted-foreground">
          <p>Want to create your own unique character? Use the button above to get started!</p>
        </div>
      </div>
    </>
  );
}