import AsyncStorage from "@react-native-async-storage/async-storage";
import type { SFSymbol } from "expo-symbols";
import { useEffect, useSyncExternalStore } from "react";

import { ApiError, deleteIdea, listIdeas, type ListIdeasOutput } from "./api.gen";
import { BackendUnavailableError } from "./lovable-api";
import { useLovableSession } from "./lovable-auth-phone";
import { SAMPLE_IDEAS, useSampleData } from "./sample-data";

export { SAMPLE_IDEAS };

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

  const sample = useSampleData();
  const signedIn = session.status === "signedIn";
  // Store screenshots: made-up ideas stand in for the account's own.
  if (sample) {
    return { session, ideas: SAMPLE_IDEAS, showingExamples: true, loading: false, failed: false, unavailable: false };
  }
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
