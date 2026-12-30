import { Stack } from "expo-router/stack";
import { colors } from "@/theme";

export const unstable_settings = { anchor: "index" };

export default function SubjectsLayout() {
  return <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }} />;
}
