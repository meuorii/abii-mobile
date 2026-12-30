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
import { duration } from "@/motion";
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
          <Routes />
        </AccountFlowProvider>
      </ToastProvider>
    </SessionProvider>
  );
}

function Routes() {
  const { state } = useSession();
  const [phase, setPhase] = useState<"splash" | "leaving" | "done">("splash");
  const [booted, setBooted] = useState(false);
  const loading = state.status === "loading";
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
            {["progress", "badges", "settings"].map((name) => (
              // Their blocks do the arriving, like on the tabs; the stack only cross-fades.
              <Stack.Screen key={name} name={name} options={{ headerShown: false, animation: "fade", animationDuration: duration.tab }} />
            ))}
          </Stack.Protected>
          <Stack.Protected guard={state.status === "signedOut"}>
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
    </View>
  );
}

const styles = StyleSheet.create({ root: { flex: 1, backgroundColor: colors.secondarySurface } });
