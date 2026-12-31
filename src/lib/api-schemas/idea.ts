import { z } from "zod/v4";

export const Platform = z.enum(["tiktok", "youtube", "instagram"]);

export const Idea = z.object({
  id: z.uuid(),
  title: z.string(),
  niche: z.string(),
  platform: Platform,
  // Predicted view potential, 0 to 100.
  score: z.number().int().min(0).max(100),
  verdict: z.string(),
  reasons: z.array(z.string()),
  hook: z.string(),
  format: z.string(),
  createdAt: z.iso.datetime({ offset: true }),
});

export const ScoreIdeaInput = z.object({
  title: z.string().trim().min(3).max(280),
  niche: z.string().trim().min(2).max(60),
  platform: Platform,
});

export type IdeaRow = {
  id: string;
  title: string;
  niche: string;
  platform: string;
  score: number;
  verdict: string;
  reasons: string[];
  hook: string;
  format: string;
  created_at: string;
};

export const IDEA_COLUMNS = "id, title, niche, platform, score, verdict, reasons, hook, format, created_at";

export function toIdea(row: IdeaRow): z.input<typeof Idea> {
  const platform = Platform.safeParse(row.platform);
  return {
    id: row.id,
    title: row.title,
    niche: row.niche,
    platform: platform.success ? platform.data : "tiktok",
    score: Math.max(0, Math.min(100, Math.round(row.score))),
    verdict: row.verdict,
    reasons: row.reasons,
    hook: row.hook,
    format: row.format,
    createdAt: new Date(row.created_at).toISOString(),
  };
}
