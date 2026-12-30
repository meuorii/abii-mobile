import { Tabs } from "expo-router/js-tabs";
import { FloatingTabBar } from "@/components/tab-bar";

export default function TabsLayout() {
  return (
    <Tabs screenOptions={{ headerShown: false, animation: "none" }} tabBar={(props) => <FloatingTabBar {...props} />}>
      <Tabs.Screen name="index" options={{ title: "Home" }} />
      <Tabs.Screen name="subjects" options={{ title: "Subjects" }} />
      <Tabs.Screen name="review" options={{ title: "Review" }} />
      <Tabs.Screen name="profile" options={{ title: "Profile" }} />
    </Tabs>
  );
}
