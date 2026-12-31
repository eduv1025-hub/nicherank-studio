import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import { SymbolView } from "expo-symbols";
import { useMemo, useState } from "react";
import { FlatList, Pressable, View } from "react-native";
import Animated from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { HeaderActions, SegmentedControl } from "@/components/native";
import { Numeral } from "@/components/Numeral";
import { Button } from "@/components/ui/Button";
import { GlassButton } from "@/components/ui/GlassButton";
import { Text } from "@/components/ui/Text";
import { tick } from "@/lib/haptics";
import { type Idea, loadIdeas, PLATFORMS, platformMeta, type PlatformFilter, setExamplesHidden, useIdeas } from "@/lib/ideas";
import { readable } from "@/lib/layout";
import { useEntrance } from "@/lib/motion";
import { type Ranked, rankIdeas } from "@/lib/ranking";
import { symbolProps } from "@/lib/symbols";
import { useThemeColors } from "@/lib/theme";

const FILTERS: { label: string; value: PlatformFilter }[] = [
  { label: "All", value: "all" },
  ...PLATFORMS.map((platform) => ({ label: platform.label, value: platform.value })),
];

export default function RankingScreen() {
  const router = useRouter();
  const c = useThemeColors();
  const insets = useSafeAreaInsets();
  const enter = useEntrance("ranking");
  const { ideas, showingExamples, loading, failed, unavailable } = useIdeas();
  const [platform, setPlatform] = useState<PlatformFilter>("all");

  const ranked = useMemo(() => rankIdeas(ideas, platform), [ideas, platform]);
  const top = ranked[0];
  const rest = ranked.slice(1);
  const open = (idea: Idea) => router.push({ pathname: "/idea/[id]", params: { id: idea.id } });

  const header = (
    <View>
      <View className="px-margin pb-inset pt-stack">
        <SegmentedControl
          options={FILTERS}
          value={platform}
          onChange={(value) => {
            tick();
            setPlatform(value);
          }}
        />
      </View>

      {loading ? (
        <Skeleton />
      ) : failed || unavailable ? (
        <View className="gap-item px-margin py-group">
          <Text className="text-[17px] text-foreground">
            {unavailable ? "Your ranking can't be reached from this preview." : "Your ranking didn't load."}
          </Text>
          {failed ? (
            <Button variant="tinted" className="self-start" onPress={() => void loadIdeas()}>
              Try again
            </Button>
          ) : null}
        </View>
      ) : top ? (
        <Animated.View entering={enter(0)}>
          <TopIdea idea={top} onPress={() => open(top)} />
          {rest.length > 0 ? (
            <View className="flex-row items-end px-margin pb-stack pt-group">
              <Text className="flex-1 text-[13px] text-muted-foreground">Position</Text>
              <Text className="text-[13px] text-muted-foreground">View potential</Text>
            </View>
          ) : null}
        </Animated.View>
      ) : (
        <View className="gap-stack px-margin py-pause">
          <Text className="text-[22px] font-bold text-foreground">
            {ideas.length === 0 ? "No ideas ranked yet" : `No ${platformMeta(platform).label} ideas yet`}
          </Text>
          <Text className="text-[17px] leading-[22px] text-muted-foreground">
            Score an idea and it takes its place on your chart.
          </Text>
        </View>
      )}
    </View>
  );

  const footer =
    showingExamples && !loading ? (
      <View className="flex-row items-center gap-item px-margin pt-group">
        <Text className="flex-1 text-[13px] text-muted-foreground">These are example ideas.</Text>
        <Button variant="ghost" className="min-h-[44px]" onPress={() => setExamplesHidden(true)}>
          Clear examples
        </Button>
      </View>
    ) : undefined;

  return (
    <View className="flex-1 bg-background">
      <HeaderActions
        actions={[{ icon: "person.circle", label: "Account", onPress: () => router.push("/account") }]}
      />
      <FlatList
        data={loading || failed || unavailable ? [] : rest}
        keyExtractor={(idea) => idea.id}
        renderItem={({ item, index }) => (
          <IdeaRow idea={item} last={index === rest.length - 1} onPress={() => open(item)} />
        )}
        ListHeaderComponent={header}
        ListFooterComponent={footer}
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={{ ...readable, paddingBottom: insets.bottom + 132 }}
      />
      <View pointerEvents="box-none" style={{ position: "absolute", left: 0, right: 0, bottom: 0 }}>
        <LinearGradient
          pointerEvents="none"
          colors={[`${c.background}00`, c.background]}
          locations={[0, 0.55]}
          style={{ position: "absolute", left: 0, right: 0, top: 0, bottom: 0 }}
        />
        <View style={{ ...readable, paddingHorizontal: 20, paddingTop: 32, paddingBottom: insets.bottom + 16 }}>
          <GlassButton label="Score an idea" prominent fullWidth systemImage="plus" onPress={() => router.push("/new")} />
        </View>
      </View>
    </View>
  );
}

/** Number 1: the idea to make next, as a band in the chart's red from edge to edge. */
function TopIdea({ idea, onPress }: { idea: Ranked<Idea>; onPress: () => void }) {
  const c = useThemeColors();
  const platform = platformMeta(idea.platform);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Number 1, ${idea.title}, view potential ${idea.score} of 100`}
      onPress={onPress}
      className="bg-primary px-margin pb-margin pt-stack active:opacity-90"
    >
      <View className="flex-row items-start">
        <Numeral size={132} className="flex-1 text-primary-foreground" style={{ lineHeight: 140, letterSpacing: -2 }}>
          1
        </Numeral>
        <View className="items-end pt-inset">
          <View style={{ flexDirection: "row", alignItems: "baseline" }}>
            <Numeral size={56} className="text-primary-foreground">
              {idea.score}
            </Numeral>
            <Text className="text-[15px] font-semibold text-primary-foreground"> /100</Text>
          </View>
          <Text className="text-[13px] font-semibold text-primary-foreground">View potential</Text>
        </View>
      </View>
      <Text className="text-[28px] font-bold leading-[34px] text-primary-foreground">{idea.title}</Text>
      <View className="mt-item flex-row items-center gap-stack">
        <SymbolView {...symbolProps(platform.icon)} size={16} tintColor={c.primaryForeground} />
        <Text className="flex-1 text-[15px] font-semibold text-primary-foreground" numberOfLines={1}>
          {idea.niche}
        </Text>
      </View>
    </Pressable>
  );
}

function IdeaRow({ idea, last, onPress }: { idea: Ranked<Idea>; last: boolean; onPress: () => void }) {
  const c = useThemeColors();
  const platform = platformMeta(idea.platform);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Number ${idea.rank}, ${idea.title}, view potential ${idea.score} of 100`}
      onPress={onPress}
      className="flex-row items-center pl-margin active:bg-secondary"
    >
      <Numeral size={40} className="w-[52px]">
        {idea.rank}
      </Numeral>
      <View
        className={last ? "min-h-[72px] flex-1 flex-row items-center gap-item py-item pr-margin" : "min-h-[72px] flex-1 flex-row items-center gap-item border-b-hairline border-border py-item pr-margin"}
      >
        <View className="flex-1 gap-inline">
          <Text className="text-[17px] font-semibold leading-[22px] text-foreground" numberOfLines={2}>
            {idea.title}
          </Text>
          <View className="flex-row items-center gap-stack">
            <SymbolView {...symbolProps(platform.icon)} size={14} tintColor={c.mutedForeground} />
            <Text className="flex-1 text-[13px] text-muted-foreground" numberOfLines={1}>
              {idea.niche}
            </Text>
          </View>
        </View>
        <Numeral size={28} className="min-w-[36px] text-right">
          {idea.score}
        </Numeral>
      </View>
    </Pressable>
  );
}

function Skeleton() {
  return (
    <View accessibilityLabel="Loading your ranking">
      <View className="h-[280px] bg-muted" />
      <View className="gap-inset px-margin pt-group">
        {[0, 1, 2].map((row) => (
          <View key={row} className="flex-row items-center gap-item">
            <View className="h-[40px] w-[40px] rounded-control bg-muted" />
            <View className="flex-1 gap-stack">
              <View className="h-[16px] rounded-control bg-muted" />
              <View className="h-[12px] w-1/2 rounded-control bg-muted" />
            </View>
          </View>
        ))}
      </View>
    </View>
  );
}
