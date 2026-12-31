// The chart's order: highest view potential first; on a tie the newer idea leads.

export type Rankable = { id: string; score: number; createdAt: string; platform: string };

export type Ranked<T> = T & { rank: number };

export function rankIdeas<T extends Rankable>(ideas: readonly T[], platform: string = "all"): Ranked<T>[] {
  return ideas
    .filter((idea) => platform === "all" || idea.platform === platform)
    .slice()
    .sort(
      (a, b) =>
        b.score - a.score ||
        Date.parse(b.createdAt) - Date.parse(a.createdAt) ||
        (a.id < b.id ? -1 : a.id > b.id ? 1 : 0),
    )
    .map((idea, index) => ({ ...idea, rank: index + 1 }));
}

/** Where one idea stands among all of them, or null when it is not in the list. */
export function positionOf(ideas: readonly Rankable[], id: string): { rank: number; of: number } | null {
  const ranked = rankIdeas(ideas);
  const found = ranked.find((idea) => idea.id === id);
  return found ? { rank: found.rank, of: ranked.length } : null;
}
