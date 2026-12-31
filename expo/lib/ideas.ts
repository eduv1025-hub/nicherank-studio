import AsyncStorage from "@react-native-async-storage/async-storage";
import type { SFSymbol } from "expo-symbols";
import { useEffect, useSyncExternalStore } from "react";

import { ApiError, deleteIdea, listIdeas, type ListIdeasOutput } from "./api.gen";
import { BackendUnavailableError } from "./lovable-api";
import { useLovableSession } from "./lovable-auth-phone";

export type Idea = ListIdeasOutput["ideas"][number];
export type Platform = "tiktok" | "youtube" | "instagram";
export type PlatformFilter = "all" | Platform;

export const PLATFORMS: { value: Platform; label: string; icon: SFSymbol }[] = [
  { value: "tiktok", label: "TikTok", icon: "music.note" },
  { value: "youtube", label: "YouTube", icon: "play" },
  { value: "instagram", label: "Instagram", icon: "camera" },
];

/** The label and symbol of a platform; a value newer than this build reads as Other. */
export function platformMeta(platform: string): { label: string; icon: SFSymbol } {
  return PLATFORMS.find((entry) => entry.value === platform) ?? { label: "Other", icon: "tag" };
}

const daysAgo = (days: number, hour: number) => {
  const date = new Date();
  date.setDate(date.getDate() - days);
  date.setHours(hour, 12, 0, 0);
  return date.toISOString();
};

// Example ideas, shown until the creator has ranked one of their own or clears them.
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

type Status = "idle" | "loading" | "ready" | "error" | "unavailable";
type State = { status: Status; own: Idea[]; examplesHidden: boolean };

const HIDDEN_KEY = "rniche.examples-hidden";
let state: State = { status: "idle", own: [], examplesHidden: false };
const listeners = new Set<() => void>();

function set(next: Partial<State>) {
  state = { ...state, ...next };
  listeners.forEach((listener) => listener());
}

AsyncStorage.getItem(HIDDEN_KEY)
  .then((value) => {
    if (value === "1") set({ examplesHidden: true });
  })
  .catch(() => {});

export async function loadIdeas(): Promise<void> {
  set({ status: "loading" });
  try {
    const { ideas } = await listIdeas();
    set({ status: "ready", own: ideas });
  } catch (error) {
    set({ status: error instanceof BackendUnavailableError ? "unavailable" : "error" });
  }
}

export function addIdea(idea: Idea) {
  set({ own: [idea, ...state.own.filter((entry) => entry.id !== idea.id)], status: "ready" });
}

const pendingDeletes = new Map<string, ReturnType<typeof setTimeout>>();

/** Takes the idea off the chart now and deletes it for good after a few seconds, unless `undo` runs first. */
export function removeIdea(idea: Idea, onFailed: () => void): () => void {
  set({ own: state.own.filter((entry) => entry.id !== idea.id) });
  const restore = () => set({ own: [idea, ...state.own.filter((entry) => entry.id !== idea.id)] });
  const timer = setTimeout(() => {
    pendingDeletes.delete(idea.id);
    deleteIdea({ id: idea.id }).catch((error) => {
      if (error instanceof ApiError && error.status === 404) return;
      restore();
      onFailed();
    });
  }, 5000);
  pendingDeletes.set(idea.id, timer);
  return () => {
    const pending = pendingDeletes.get(idea.id);
    if (!pending) return;
    clearTimeout(pending);
    pendingDeletes.delete(idea.id);
    restore();
  };
}

export function setExamplesHidden(hidden: boolean) {
  set({ examplesHidden: hidden });
  AsyncStorage.setItem(HIDDEN_KEY, hidden ? "1" : "0").catch(() => {});
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** The chart's ideas: the creator's own once they have one, the examples until then. */
export function useIdeas() {
  const session = useLovableSession();
  const current = useSyncExternalStore(
    subscribe,
    () => state,
    () => state,
  );

  useEffect(() => {
    if (session.status === "signedIn" && state.status === "idle") void loadIdeas();
    if (session.status === "signedOut" && (state.status !== "idle" || state.own.length > 0)) {
      set({ status: "idle", own: [] });
    }
  }, [session.status]);

  const signedIn = session.status === "signedIn";
  const own = signedIn ? current.own : [];
  const showingExamples = own.length === 0 && !current.examplesHidden;
  return {
    session,
    ideas: showingExamples ? SAMPLE_IDEAS : own,
    showingExamples,
    loading: session.status === "loading" || (signedIn && (current.status === "loading" || current.status === "idle")),
    failed: signedIn && current.status === "error",
    unavailable: signedIn && current.status === "unavailable",
  };
}
