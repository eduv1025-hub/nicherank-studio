import { ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Text } from "@/components/ui/Text";
import { readable } from "@/lib/layout";

const SECTIONS: { title: string; body: string }[] = [
  {
    title: "What RNiche handles",
    body: "When you sign in, RNiche receives your account details from the sign-in page: your email address and, when you give them, your name and picture. When you score an idea, RNiche saves the idea you wrote, its niche, the platform you chose and the score and notes it produced.",
  },
  {
    title: "What it is used for",
    body: "Your account keeps your ranking yours and brings it back when you sign in again. Your idea, niche and platform are sent to an AI model service to work out the score, the reasons, the opening line and the format. Only you can read your ideas in the app.",
  },
  {
    title: "What stays on your phone",
    body: "An idea you have started writing, the platform you last chose and whether you cleared the example ideas are kept on this phone only.",
  },
  {
    title: "Removing your data",
    body: "Open an idea and use Remove idea to delete it from your ranking. To delete your account, open Account, then Manage account. Deleting your account removes your sign-in; remove your ideas first if you want them deleted too.",
  },
];

export default function PrivacyPolicyScreen() {
  const insets = useSafeAreaInsets();
  return (
    <ScrollView
      className="flex-1 bg-background"
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={{ ...readable, paddingHorizontal: 20, paddingTop: 16, paddingBottom: insets.bottom + 32 }}
    >
      {SECTIONS.map((section) => (
        <View key={section.title} className="mb-group">
          <Text className="mb-stack text-[17px] font-semibold text-foreground">{section.title}</Text>
          <Text className="text-[17px] leading-[24px] text-foreground">{section.body}</Text>
        </View>
      ))}
    </ScrollView>
  );
}
