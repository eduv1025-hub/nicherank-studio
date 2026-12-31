import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiError, apiGet, apiHandlers, apiPost } from "@/lib/api-route";
import { Idea, IDEA_COLUMNS, ScoreIdeaInput, toIdea } from "@/lib/api-schemas/idea";

export const Route = createFileRoute("/api/public/ideas")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listIdeas",
        summary: "The signed-in creator's ideas, highest view potential first.",
        output: z.object({ ideas: z.array(Idea) }),
        handler: async ({ supabase }) => {
          const { data, error } = await supabase
            .from("ideas")
            .select(IDEA_COLUMNS)
            .order("score", { ascending: false })
            .order("created_at", { ascending: false })
            .order("id", { ascending: true })
            .limit(200);
          if (error) throw error;
          return { ideas: data.map(toIdea) };
        },
      }),
      apiPost({
        name: "scoreIdea",
        summary: "Scores an idea's view potential with AI and saves it to the creator's ranking.",
        input: ScoreIdeaInput,
        output: Idea,
        handler: async ({ input, supabase }) => {
          const { scoreIdeaWithAI, ScoringError } = await import("@/lib/idea-scoring.server");
          let scored;
          try {
            scored = await scoreIdeaWithAI(input);
          } catch (error) {
            if (error instanceof ScoringError) throw apiError(error.status, error.message);
            throw error;
          }
          const { data, error } = await supabase
            .from("ideas")
            .insert({ title: input.title, niche: input.niche, platform: input.platform, ...scored })
            .select(IDEA_COLUMNS)
            .single();
          if (error) throw error;
          return toIdea(data);
        },
      }),
    ),
  },
});
