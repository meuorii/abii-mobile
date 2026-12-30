import { View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useSession } from "@/auth/session";
import { OfflineState } from "@/components/states";
import { colors, spacing } from "@/theme";

export default function OfflineScreen() {
  const { state, restore } = useSession();
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
      <View style={{ flex: 1, justifyContent: "center", padding: spacing.xl }}>
        <OfflineState title={state.status === "offline" && state.storage ? "Saved login problem" : undefined} message={state.status === "offline" ? state.message : undefined} onRetry={() => void restore()} />
      </View>
    </SafeAreaView>
  );
}
