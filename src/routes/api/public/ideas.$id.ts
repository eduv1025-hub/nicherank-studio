import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiDelete, apiError, apiHandlers } from "@/lib/api-route";

export const Route = createFileRoute("/api/public/ideas/$id")({
  server: {
    handlers: apiHandlers(
      apiDelete({
        name: "deleteIdea",
        summary: "Removes one of the signed-in creator's ideas.",
        input: z.object({ id: z.string() }),
        output: z.object({ id: z.string() }),
        handler: async ({ input, supabase }) => {
          if (!z.uuid().safeParse(input.id).success) throw apiError(404, "Idea not found");
          const { data, error } = await supabase.from("ideas").delete().eq("id", input.id).select("id");
          if (error) throw error;
          if (data.length === 0) throw apiError(404, "Idea not found");
          return { id: input.id };
        },
      }),
    ),
  },
});
