import { Stack } from "expo-router/stack";
import { holdForTransition } from "@/mascot/stage";
import { colors } from "@/theme";

export const unstable_settings = { anchor: "index" };

export default function SubjectsLayout() {
  return <Stack screenListeners={{ focus: holdForTransition }} screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }} />;
}
