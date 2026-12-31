import { describe, expect, test } from "bun:test";

import { positionOf, rankIdeas } from "./ranking";

const ideas = [
  { id: "a", score: 54, createdAt: "2026-12-01T10:00:00.000Z", platform: "tiktok" },
  { id: "b", score: 88, createdAt: "2026-12-02T10:00:00.000Z", platform: "youtube" },
  { id: "c", score: 71, createdAt: "2026-12-03T10:00:00.000Z", platform: "tiktok" },
  { id: "d", score: 71, createdAt: "2026-12-05T10:00:00.000Z", platform: "instagram" },
];

describe("rankIdeas", () => {
  test("the idea with the most view potential is number 1", () => {
    const ranked = rankIdeas(ideas);
    expect(ranked.map((idea) => idea.id)).toEqual(["b", "d", "c", "a"]);
    expect(ranked.map((idea) => idea.rank)).toEqual([1, 2, 3, 4]);
  });

  test("a platform filter ranks only that platform's ideas, from 1", () => {
    const ranked = rankIdeas(ideas, "tiktok");
    expect(ranked.map((idea) => [idea.id, idea.rank])).toEqual([
      ["c", 1],
      ["a", 2],
    ]);
  });

  test("positionOf tells where a new idea landed", () => {
    expect(positionOf(ideas, "c")).toEqual({ rank: 3, of: 4 });
    expect(positionOf(ideas, "missing")).toBeNull();
  });
});
