import { useLocalSearchParams, useRouter } from "expo-router";
import { SymbolView } from "expo-symbols";
import { useEffect, useRef } from "react";
import { ScrollView, View } from "react-native";
import Animated from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { HeaderActions } from "@/components/native";
import { Numeral } from "@/components/Numeral";
import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { useToast } from "@/components/ui/Toast";
import { platformMeta, removeIdea, useIdeas } from "@/lib/ideas";
import { readable } from "@/lib/layout";
import { useEntrance } from "@/lib/motion";
import { positionOf } from "@/lib/ranking";
import { symbolProps } from "@/lib/symbols";
import { useThemeColors } from "@/lib/theme";

export default function IdeaScreen() {
  const { id, fresh } = useLocalSearchParams<{ id: string; fresh?: string }>();
  const router = useRouter();
  const c = useThemeColors();
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const enter = useEntrance(fresh ? `idea-${id}` : "idea");
  const { ideas, showingExamples, loading } = useIdeas();
  const idea = ideas.find((entry) => entry.id === id);
  const position = idea ? positionOf(ideas, idea.id) : null;
  const announced = useRef(false);

  // The ending of scoring: say where the new idea landed on the chart.
  useEffect(() => {
    if (!fresh || !position || announced.current) return;
    announced.current = true;
    toast.show({
      message: position.rank === 1 ? "Straight in at number 1" : `In at number ${position.rank} of ${position.of}`,
    });
  }, [fresh, position, toast]);

  if (!idea || !position) {
    return (
      <View className="flex-1 gap-item bg-background px-margin pt-pause">
        <Text className="text-[22px] font-bold text-foreground">{loading ? "Opening idea…" : "This idea is no longer on your chart"}</Text>
        {loading ? null : (
          <Button variant="tinted" className="self-start" onPress={() => router.back()}>
            Back to ranking
          </Button>
        )}
      </View>
    );
  }

  const platform = platformMeta(idea.platform);

  function remove() {
    if (!idea) return;
    const undo = removeIdea(idea, () => toast.show({ message: "Couldn't remove the idea, so it's back on your chart" }));
    router.back();
    toast.show({ message: "Idea removed", action: { label: "Undo", onPress: undo } });
  }

  return (
    <ScrollView
      className="flex-1 bg-background"
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={{ ...readable, paddingHorizontal: 20, paddingBottom: insets.bottom + 48 }}
    >
      {showingExamples ? null : <HeaderActions actions={[{ icon: "trash", label: "Remove idea", onPress: remove }]} />}

      <Animated.View entering={enter(0)}>
       <View className="flex-row items-end">
        <View className="flex-1 flex-row items-baseline">
          <Numeral size={120} className="text-primary" style={{ lineHeight: 128, letterSpacing: -2 }}>
            {position.rank}
          </Numeral>
          <Text className="text-[15px] font-semibold text-muted-foreground"> of {position.of}</Text>
        </View>
        <View className="items-end pb-item">
          <View className="flex-row items-baseline">
            <Numeral size={56}>{idea.score}</Numeral>
            <Text className="text-[15px] font-semibold text-muted-foreground"> /100</Text>
          </View>
          <Text className="text-[13px] text-muted-foreground">View potential</Text>
        </View>
       </View>
      </Animated.View>

      <Animated.View entering={enter(1)}>
        <Text selectable className="text-[28px] font-bold leading-[34px] text-foreground">
          {idea.title}
        </Text>
        <View className="mt-item flex-row items-center gap-stack">
          <SymbolView {...symbolProps(platform.icon)} size={16} tintColor={c.mutedForeground} />
          <Text className="flex-1 text-[15px] text-muted-foreground">
            {platform.label}, {idea.niche}
          </Text>
        </View>
        <Text className="mt-group text-[17px] leading-[24px] text-foreground">{idea.verdict}</Text>
      </Animated.View>

      <Animated.View entering={enter(2)}>
        {idea.hook ? (
          <View className="mt-group rounded-card bg-card p-inset">
            <Text className="mb-stack text-[13px] text-muted-foreground">A stronger opening</Text>
            <Text selectable className="text-[22px] font-semibold leading-[28px] text-foreground">
              {idea.hook}
            </Text>
          </View>
        ) : null}

        {idea.reasons.length > 0 ? (
          <View className="mt-group">
            <Text className="mb-stack text-[13px] text-muted-foreground">Why it ranks here</Text>
            {idea.reasons.map((reason, index) => (
              <View
                key={reason}
                className={
                  index === idea.reasons.length - 1
                    ? "min-h-[44px] justify-center py-item"
                    : "min-h-[44px] justify-center border-b-hairline border-border py-item"
                }
              >
                <Text className="text-[17px] leading-[22px] text-foreground">{reason}</Text>
              </View>
            ))}
          </View>
        ) : null}

        {idea.format ? (
          <View className="mt-group">
            <Text className="mb-stack text-[13px] text-muted-foreground">Best made as</Text>
            <Text className="text-[17px] leading-[22px] text-foreground">{idea.format}</Text>
          </View>
        ) : null}
      </Animated.View>
    </ScrollView>
  );
}
