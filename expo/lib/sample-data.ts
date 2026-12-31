// Sample-data mode for store screenshots: a link with `lovable-sample-data=1` turns it on and `=0` turns it off.
// While on, the chart shows these made-up ideas in place of the account's own. Held in memory only, so a restart
// turns it off; writes and the database are untouched.
import { useSyncExternalStore } from "react";

import type { ListIdeasOutput } from "./api.gen";

type Idea = ListIdeasOutput["ideas"][number];

let on = false;
const listeners = new Set<() => void>();

export function setSampleData(value: boolean) {
  if (on === value) return;
  on = value;
  listeners.forEach((listener) => listener());
}

/** Reads the link's `lovable-sample-data` value; anything but "1" or "0" leaves the mode as it is. */
export function applySampleDataParam(value: unknown) {
  const flag = Array.isArray(value) ? value[0] : value;
  if (flag === "1") setSampleData(true);
  if (flag === "0") setSampleData(false);
}

export function useSampleData(): boolean {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    () => on,
    () => on,
  );
}

const daysAgo = (days: number, hour: number) => {
  const date = new Date();
  date.setDate(date.getDate() - days);
  date.setHours(hour, 12, 0, 0);
  return date.toISOString();
};

// Made-up ideas: shown until the creator has ranked one of their own or clears them, and in sample-data mode.
export const SAMPLE_IDEAS: Idea[] = [
  {
    id: "sample-1",
    title: "I ate like a 1950s housewife for a week on $40",
    niche: "Budget cooking",
    platform: "youtube",
    score: 86,
    verdict: "A clear challenge with a number and a time limit, in a niche that shares well.",
    reasons: [
      "The $40 limit gives viewers a result to wait for",
      "Nostalgia angle reaches beyond regular cooking viewers",
      "Works as a long video and as daily clips",
    ],
    hook: "My grandmother fed six people on $40 a week. I tried it for seven days.",
    format: "12 to 15 minute video, one chapter per day",
    createdAt: daysAgo(2, 19),
  },
  {
    id: "sample-2",
    title: "3 stretches that fixed my desk-job back pain",
    niche: "Home fitness",
    platform: "tiktok",
    score: 78,
    verdict: "A common problem and a quick fix people can try before the video ends.",
    reasons: [
      "Back pain is a search people already make",
      "Short enough to watch twice, which lifts reach",
      "Crowded topic, so the opening has to be specific",
    ],
    hook: "If you sit eight hours a day, do this before you stand up.",
    format: "25 to 35 second clip, one take per stretch",
    createdAt: daysAgo(1, 8),
  },
  {
    id: "sample-3",
    title: "What $1,500 rent gets you in 5 different cities",
    niche: "City living",
    platform: "instagram",
    score: 73,
    verdict: "Comparison content that starts arguments in the comments, which carries it further.",
    reasons: [
      "Viewers from each city share and defend it",
      "Easy to follow with the sound off",
      "Needs footage from five places, so it is slow to make",
    ],
    hook: "Same rent. Five cities. One of these is a closet.",
    format: "Carousel of 6 slides, or a 40 second reel",
    createdAt: daysAgo(5, 13),
  },
  {
    id: "sample-4",
    title: "Reading the worst-reviewed book in every genre",
    niche: "Book reviews",
    platform: "youtube",
    score: 64,
    verdict: "A fun series idea, though each episode depends on how well the book is known.",
    reasons: [
      "A series gives people a reason to come back",
      "Negative reviews hold attention longer",
      "Small niche, so the ceiling is lower",
    ],
    hook: "This book has 11,000 one-star reviews. I read all 400 pages.",
    format: "8 to 10 minute video, one genre each",
    createdAt: daysAgo(9, 21),
  },
  {
    id: "sample-5",
    title: "My morning routine as a freelance designer",
    niche: "Freelance life",
    platform: "instagram",
    score: 47,
    verdict: "Pleasant to watch, but there is no question it answers or reason to share it.",
    reasons: [
      "Routine videos are everywhere, so it blends in",
      "No result or surprise to wait for",
      "Would lift with one unusual habit as the lead",
    ],
    hook: "The one thing I do at 6am that doubled my client work.",
    format: "30 second reel with on-screen captions",
    createdAt: daysAgo(12, 7),
  },
  {
    id: "sample-6",
    title: "Unboxing my new keyboard",
    niche: "Tech setups",
    platform: "tiktok",
    score: 38,
    verdict: "Without a known product or a twist, few people outside your followers will stop for it.",
    reasons: [
      "Unboxings only travel for products people are waiting on",
      "Nothing in the idea says why this keyboard matters",
      "A sound test or a price reveal would give it a hook",
    ],
    hook: "This $30 keyboard sounds better than my $200 one. Listen.",
    format: "15 to 20 second sound-test clip",
    createdAt: daysAgo(15, 16),
  },
];
