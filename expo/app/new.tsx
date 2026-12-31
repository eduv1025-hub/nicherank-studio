import AsyncStorage from "@react-native-async-storage/async-storage";
import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { ActivityIndicator, KeyboardAvoidingView, Platform as OS, Pressable, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { SegmentedControl } from "@/components/native";
import { Input } from "@/components/ui/Input";
import { Text } from "@/components/ui/Text";
import { ApiError, scoreIdea } from "@/lib/api.gen";
import { success, tick } from "@/lib/haptics";
import { addIdea, type Platform, PLATFORMS, platformMeta } from "@/lib/ideas";
import { readable } from "@/lib/layout";
import { BackendUnavailableError } from "@/lib/lovable-api";
import { LovableAuthError, signIn, signUp, useLovableSession } from "@/lib/lovable-auth-phone";
import { keyboardScrollProps } from "@/lib/motion";
import { useThemeColors } from "@/lib/theme";

const DRAFT_KEY = "rniche.draft";
const OPTIONS = PLATFORMS.map((platform) => ({ label: platform.label, value: platform.value }));

function authMessage(error: unknown): string {
  if (!(error instanceof LovableAuthError)) return "Sign-in did not complete. Try again.";
  switch (error.code) {
    case "web_preview":
      return "Your browser blocked the sign-in window. Allow pop-ups, then try again.";
    case "native_module_missing":
      return "This version of the app is older than sign-in. Install the latest version, then try again.";
    case "not_configured":
      return "Sign-in is not set up in this version of the app.";
    case "network":
      return "Could not reach the sign-in service. Check your connection, then try again.";
    default:
      return "Sign-in did not complete. Try again.";
  }
}

export default function NewIdeaScreen() {
  const router = useRouter();
  const c = useThemeColors();
  const insets = useSafeAreaInsets();
  const session = useLovableSession();
  const [title, setTitle] = useState("");
  const [niche, setNiche] = useState("");
  const [platform, setPlatform] = useState<Platform>("tiktok");
  const [restored, setRestored] = useState(false);
  const [busy, setBusy] = useState<"scoring" | "auth" | null>(null);
  const [slow, setSlow] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // A half-written idea waits here, also across the trip to the sign-in page.
  useEffect(() => {
    AsyncStorage.getItem(DRAFT_KEY)
      .then((saved) => {
        if (!saved) return;
        const draft = JSON.parse(saved) as { title?: string; niche?: string; platform?: Platform };
        if (draft.title) setTitle(draft.title);
        if (draft.niche) setNiche(draft.niche);
        if (draft.platform && PLATFORMS.some((entry) => entry.value === draft.platform)) setPlatform(draft.platform);
      })
      .catch(() => {})
      .finally(() => setRestored(true));
  }, []);

  useEffect(() => {
    if (!restored) return;
    AsyncStorage.setItem(DRAFT_KEY, JSON.stringify({ title, niche, platform })).catch(() => {});
  }, [restored, title, niche, platform]);

  const idea = title.trim().replace(/\s+/g, " ");
  const field = niche.trim().replace(/\s+/g, " ");
  const signedIn = session.status === "signedIn";

  function validate(): boolean {
    if (idea.length < 3) {
      setError("Write your idea first, in a sentence or a title.");
      return false;
    }
    if (field.length < 2) {
      setError("Add the niche this idea is for.");
      return false;
    }
    return true;
  }

  async function score() {
    if (!validate()) return;
    setError(null);
    setSlow(false);
    setBusy("scoring");
    const timer = setTimeout(() => setSlow(true), 2500);
    try {
      const scored = await scoreIdea({ title: idea.slice(0, 280), niche: field.slice(0, 60), platform });
      addIdea(scored);
      success();
      await AsyncStorage.setItem(DRAFT_KEY, JSON.stringify({ platform })).catch(() => {});
      router.replace({ pathname: "/idea/[id]", params: { id: scored.id, fresh: "1" } });
    } catch (caught) {
      if (caught instanceof BackendUnavailableError) setError("Scoring can't be reached from this preview.");
      else if (caught instanceof ApiError && caught.status === 401) setError("Your sign-in ended. Sign in again to score this idea.");
      else if (caught instanceof ApiError && caught.status < 500 && caught.status !== 400) setError(caught.message);
      else if (caught instanceof ApiError && caught.status === 503) setError(caught.message);
      else setError("Scoring didn't go through. Your idea is kept here, so try again.");
      setBusy(null);
    } finally {
      clearTimeout(timer);
    }
  }

  // Called straight from the tap: the browser only opens the sign-in window inside it.
  function authenticate(action: () => Promise<unknown>) {
    setError(null);
    setBusy("auth");
    action()
      .catch((caught: unknown) => setError(authMessage(caught)))
      .finally(() => setBusy(null));
  }

  const scoring = busy === "scoring";

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={OS.OS === "ios" ? "padding" : "height"}>
      <ScrollView
        className="flex-1 bg-background"
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={{ ...readable, paddingHorizontal: 20, paddingTop: 16, paddingBottom: insets.bottom + 32 }}
        {...keyboardScrollProps}
      >
        <Text className="mb-stack text-[13px] text-muted-foreground">Idea</Text>
        <Input
          value={title}
          onChangeText={setTitle}
          editable={!scoring}
          multiline
          maxLength={280}
          placeholder="A title, a story or what happens in it"
          placeholderTextColor={c.mutedForeground}
          className="min-h-[112px] text-[17px] leading-[22px]"
          style={{ textAlignVertical: "top" }}
          accessibilityLabel="Idea"
        />

        <Text className="mb-stack mt-group text-[13px] text-muted-foreground">Niche</Text>
        <Input
          value={niche}
          onChangeText={setNiche}
          editable={!scoring}
          maxLength={60}
          placeholder="Home fitness, budget cooking"
          placeholderTextColor={c.mutedForeground}
          className="text-[17px]"
          returnKeyType="done"
          accessibilityLabel="Niche"
        />

        <Text className="mb-stack mt-group text-[13px] text-muted-foreground">Posting to</Text>
        <SegmentedControl
          options={OPTIONS}
          value={platform}
          onChange={(value) => {
            if (scoring) return;
            tick();
            setPlatform(value);
          }}
        />

        {error ? (
          <Text accessibilityRole="alert" className="mt-group text-[15px] leading-[20px] text-destructive">
            {error}
          </Text>
        ) : null}

        {scoring ? (
          <View className="mt-group gap-item" accessibilityLabel="Scoring your idea">
            <Text className="text-[15px] text-muted-foreground">
              {slow ? `Weighing it against what ${platformMeta(platform).label} rewards…` : "Reading your idea…"}
            </Text>
            <View className="flex-row items-center gap-inset">
              <View className="h-[72px] w-[72px] rounded-control bg-muted" />
              <View className="flex-1 gap-stack">
                <View className="h-[16px] rounded-control bg-muted" />
                <View className="h-[16px] w-2/3 rounded-control bg-muted" />
              </View>
            </View>
          </View>
        ) : session.status === "loading" ? (
          <View className="mt-group min-h-[50px] items-center justify-center">
            <ActivityIndicator color={c.mutedForeground} />
          </View>
        ) : signedIn ? (
          <PrimaryButton label="Score idea" onPress={() => void score()} />
        ) : (
          <View className="mt-group gap-stack">
            <Text className="text-[15px] leading-[20px] text-muted-foreground">
              Scoring uses your account, so your ranking is kept for you.
            </Text>
            <PrimaryButton label="Sign in to score" busy={busy === "auth"} onPress={() => authenticate(signIn)} flush />
            <Pressable
              accessibilityRole="button"
              disabled={busy === "auth"}
              onPress={() => authenticate(signUp)}
              className="min-h-[50px] items-center justify-center rounded-control active:bg-secondary"
            >
              <Text className="text-[17px] font-semibold text-primary">Create account</Text>
            </Pressable>
          </View>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function PrimaryButton({ label, onPress, busy, flush }: { label: string; onPress: () => void; busy?: boolean; flush?: boolean }) {
  const c = useThemeColors();
  return (
    <Pressable
      accessibilityRole="button"
      disabled={busy}
      onPress={onPress}
      className={`${flush ? "" : "mt-group "}min-h-[50px] items-center justify-center rounded-full bg-primary px-margin active:opacity-80`}
    >
      {busy ? (
        <ActivityIndicator color={c.primaryForeground} />
      ) : (
        <Text className="text-[17px] font-semibold text-primary-foreground">{label}</Text>
      )}
    </Pressable>
  );
}
