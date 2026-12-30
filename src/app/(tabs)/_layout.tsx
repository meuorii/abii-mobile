import { Tabs } from "expo-router/js-tabs";
import { Easing } from "react-native";
import { FloatingTabBar } from "@/components/tab-bar";
import { holdForTransition } from "@/mascot/stage";
import { useLiveReducedMotion } from "@/mascot/use-motion";
import { duration, RISE } from "@/motion";

export default function TabsLayout() {
  const reduced = useLiveReducedMotion();
  return (
    <Tabs screenListeners={{ focus: holdForTransition }} screenOptions={{
      headerShown: false,
      transitionSpec: { animation: "timing", config: { duration: duration.tab, easing: Easing.out(Easing.cubic) } },
      // Fade with a slight shift towards the tab's side; reduced motion only fades.
      sceneStyleInterpolator: ({ current }) => ({
        sceneStyle: {
          opacity: current.progress.interpolate({ inputRange: [-1, 0, 1], outputRange: [0, 1, 0] }),
          transform: [{ translateX: current.progress.interpolate({ inputRange: [-1, 0, 1], outputRange: reduced ? [0, 0, 0] : [-RISE.tabShift, 0, RISE.tabShift] }) }],
        },
      }),
    }} tabBar={(props) => <FloatingTabBar {...props} />}>
      <Tabs.Screen name="index" options={{ title: "Home" }} />
      <Tabs.Screen name="subjects" options={{ title: "Subjects" }} />
      <Tabs.Screen name="review" options={{ title: "Review" }} />
      <Tabs.Screen name="profile" options={{ title: "Profile" }} />
    </Tabs>
  );
}
