import { Link } from "expo-router";
import * as WebBrowser from "expo-web-browser";
import { useEffect, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Numeral } from "@/components/Numeral";
import { Text } from "@/components/ui/Text";
import { readable } from "@/lib/layout";
import { LovableAuthError, signIn, signOut, signUp, useLovableSession } from "@/lib/lovable-auth-phone";
import { useThemeColors } from "@/lib/theme";

const ISSUER = (process.env.EXPO_PUBLIC_LOVABLE_AUTH_ISSUER ?? "").replace(/\/+$/, "");

function messageFor(error: unknown): string {
  if (!(error instanceof LovableAuthError)) return "Something went wrong. Try again.";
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

export default function AccountScreen() {
  const c = useThemeColors();
  const insets = useSafeAreaInsets();
  const session = useLovableSession();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const [accountURL, setAccountURL] = useState<string | null>(null);

  useEffect(() => {
    if (!ISSUER) return;
    fetch(`${ISSUER}/.well-known/openid-configuration`)
      .then((response) => response.json())
      .then((discovery: { account_endpoint?: unknown }) =>
        setAccountURL(typeof discovery.account_endpoint === "string" ? discovery.account_endpoint : null),
      )
      .catch(() => setAccountURL(null));
  }, []);

  // Called straight from the tap: the browser only opens the sign-in window inside it.
  function run(action: () => Promise<unknown>) {
    setBusy(true);
    setError(null);
    action()
      .catch((caught: unknown) => setError(caught))
      .finally(() => setBusy(false));
  }

  const shownError = error ?? session.error;

  return (
    <ScrollView
      className="flex-1 bg-background"
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={{ ...readable, paddingHorizontal: 20, paddingTop: 16, paddingBottom: insets.bottom + 32 }}
    >
      <Numeral size={56} className="text-primary" style={{ letterSpacing: -1 }}>
        RNICHE
      </Numeral>

      {session.status === "loading" ? (
        <View className="min-h-[96px] items-start justify-center">
          <ActivityIndicator color={c.mutedForeground} />
        </View>
      ) : session.status === "signedIn" ? (
        <View className="mt-item">
          <Text className="text-[22px] font-bold leading-[28px] text-foreground">
            {session.user.name ?? session.user.email ?? "Your account"}
          </Text>
          {session.user.name && session.user.email ? (
            <Text className="mt-inline text-[15px] text-muted-foreground">{session.user.email}</Text>
          ) : null}
          <View className="mt-group gap-stack">
            {accountURL ? (
              <SecondaryButton
                label="Manage account"
                disabled={busy}
                onPress={() => void WebBrowser.openBrowserAsync(accountURL)}
              />
            ) : null}
            <SecondaryButton label="Sign out" disabled={busy} onPress={() => run(signOut)} />
          </View>
        </View>
      ) : (
        <View className="mt-item">
          <Text className="text-[17px] leading-[24px] text-foreground">
            Sign in to score your own ideas and keep your ranking on every phone you use.
          </Text>
          <View className="mt-group gap-stack">
            <Pressable
              accessibilityRole="button"
              disabled={busy}
              onPress={() => run(signIn)}
              className="min-h-[50px] items-center justify-center rounded-full bg-primary active:opacity-80"
            >
              {busy ? (
                <ActivityIndicator color={c.primaryForeground} />
              ) : (
                <Text className="text-[17px] font-semibold text-primary-foreground">Sign in</Text>
              )}
            </Pressable>
            <SecondaryButton label="Create account" disabled={busy} onPress={() => run(signUp)} />
          </View>
        </View>
      )}

      {shownError ? (
        <Text accessibilityRole="alert" className="mt-inset text-[15px] leading-[20px] text-destructive">
          {messageFor(shownError)}
        </Text>
      ) : null}

      <Link href="/privacy-policy" asChild>
        <Pressable accessibilityRole="link" className="mt-group min-h-[44px] justify-center self-start">
          <Text className="text-[15px] text-muted-foreground underline">Privacy policy</Text>
        </Pressable>
      </Link>
    </ScrollView>
  );
}

function SecondaryButton({ label, onPress, disabled }: { label: string; onPress: () => void; disabled?: boolean }) {
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      className="min-h-[50px] items-center justify-center rounded-full bg-secondary active:opacity-80"
    >
      <Text className="text-[17px] font-semibold text-foreground">{label}</Text>
    </Pressable>
  );
}
