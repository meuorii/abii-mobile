import { Onest_400Regular, Onest_600SemiBold, Onest_700Bold, useFonts } from "@expo-google-fonts/onest";
import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { useCallback, useEffect, useState } from "react";
import { StyleSheet, View } from "react-native";
import { AccountFlowProvider } from "@/auth/flow";
import { SessionProvider, useSession } from "@/auth/session";
import { Splash } from "@/components/splash";
import { ToastProvider } from "@/components/toast";
import { holdForTransition } from "@/mascot/stage";
import { duration } from "@/motion";
import { hasUsedApp, needsOnboarding } from "@/onboarding/logic";
import { OnboardingProvider, useOnboarding } from "@/onboarding/provider";
import { PERF } from "@/perf";
import { PerfOverlay } from "@/perf/overlay";
import { colors, fonts } from "@/theme";

void SplashScreen.preventAutoHideAsync();

// Without this, expo-router falls back to the open route with the shortest name, not the first one listed.
export const unstable_settings = { anchor: "welcome" };

export default function RootLayout() {
  const [loaded, error] = useFonts({ Onest_400Regular, Onest_600SemiBold, Onest_700Bold, CuteDino: require("../../assets/fonts/cute-dino.otf") });

  useEffect(() => {
    if (loaded || error) void SplashScreen.hideAsync();
  }, [loaded, error]);

  if (!loaded && !error) return null;
  return (
    <SessionProvider>
      <StatusBar style="dark" />
      <ToastProvider>
        <AccountFlowProvider>
          <OnboardingProvider>
            <Routes />
          </OnboardingProvider>
        </AccountFlowProvider>
      </ToastProvider>
    </SessionProvider>
  );
}

function Routes() {
  const { state } = useSession();
  const [phase, setPhase] = useState<"splash" | "leaving" | "done">("splash");
  const [booted, setBooted] = useState(false);
  const { seen, finish } = useOnboarding();
  // The splash also waits for the onboarding flag, so Welcome never flashes first.
  const loading = state.status === "loading" || seen === null;
  const lostLogin = state.status === "signedOut" && Boolean(state.notice);
  const introduce = needsOnboarding(state.status, lostLogin, seen);
  const used = hasUsedApp(state.status, lostLogin);
  // Only when the session changes, so the development reset is not undone at once.
  useEffect(() => {
    if (used) finish();
  }, [used, finish]);
  // A later reload, such as Retry while offline, brings the splash back.
  if (loading && phase === "done") setPhase("splash");
  const leave = useCallback(() => setPhase("leaving"), []);
  const done = useCallback(() => {
    setPhase("done");
    setBooted(true);
  }, []);

  // The first screen is drawn only when the splash starts to leave, so its entrance is seen.
  return (
    <View style={styles.root}>
      {phase !== "splash" && !loading ? (
        <Stack
          screenListeners={{ focus: holdForTransition }}
          screenOptions={{
            headerStyle: { backgroundColor: colors.background },
            headerTintColor: colors.foreground,
            headerTitleStyle: { fontFamily: fonts.semibold },
            headerShadowVisible: false,
            contentStyle: { backgroundColor: colors.background },
          }}
        >
          <Stack.Protected guard={state.status === "signedIn"}>
            <Stack.Screen name="(tabs)" options={{ headerShown: false, animation: "fade" }} />
            <Stack.Screen name="flashcard-editor" options={{ headerShown: false }} />
            <Stack.Screen name="paste" options={{ headerShown: false }} />
            <Stack.Screen name="review-setup" options={{ headerShown: false }} />
            <Stack.Screen name="quiz/[sessionId]" options={{ headerShown: false, gestureEnabled: false }} />
            {["progress", "badges", "settings", "notifications", "notification-settings"].map((name) => (
              // Their blocks do the arriving, like on the tabs; the stack only cross-fades.
              <Stack.Screen key={name} name={name} options={{ headerShown: false, animation: "fade", animationDuration: duration.tab }} />
            ))}
          </Stack.Protected>
          <Stack.Protected guard={introduce}>
            <Stack.Screen name="onboarding" options={{ headerShown: false, animation: "fade" }} />
          </Stack.Protected>
          <Stack.Protected guard={state.status === "signedOut" && !introduce}>
            <Stack.Screen name="welcome" options={{ headerShown: false }} />
            {["register", "login", "verify", "forgot", "code", "reset"].map((name) => (
              // Their own motion does the moving; the stack only cross-fades.
              <Stack.Screen key={name} name={name} options={{ headerShown: false, animation: "fade" }} />
            ))}
          </Stack.Protected>
          <Stack.Protected guard={state.status === "offline"}>
            <Stack.Screen name="offline" options={{ headerShown: false }} />
          </Stack.Protected>
          <Stack.Protected guard={__DEV__ && state.status === "signedIn"}>
            <Stack.Screen name="components" options={{ title: "Components" }} />
            <Stack.Screen name="connection" options={{ title: "Connection" }} />
            <Stack.Screen name="abii" options={{ title: "Abii test" }} />
          </Stack.Protected>
        </Stack>
      ) : null}
      {phase !== "done" ? <Splash ready={!loading} wholeLoop={!booted} onLeave={leave} onDone={done} /> : null}
      {PERF ? <PerfOverlay /> : null}
    </View>
  );
}

const styles = StyleSheet.create({ root: { flex: 1, backgroundColor: colors.secondarySurface } });
