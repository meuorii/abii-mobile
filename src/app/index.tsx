import { router } from "expo-router";
import { useState } from "react";
import { ActivityIndicator, Text } from "react-native";
import { useSession } from "@/auth/session";
import { Button, Notice, Screen } from "@/components/ui";
import { colors, type } from "@/theme";

export default function HomeScreen() {
  const { state, signOut, restore } = useSession();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const logout = async () => {
    setBusy(true);
    setError("");
    try {
      await signOut();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Sign-out could not be confirmed.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen>
      {state.status === "loading" && <ActivityIndicator color={colors.primary} accessibilityLabel="Loading your account" />}
      {state.status === "offline" && (
        <>
          <Notice tone="error">{state.message}</Notice>
          <Button label="Retry" onPress={() => void restore()} />
        </>
      )}
      {state.status === "signedOut" && (
        <>
          <Text style={type.heading}>Welcome to Abii</Text>
          <Button label="Log in" onPress={() => router.push("/login")} />
        </>
      )}
      {state.status === "signedIn" && (
        <>
          <Text style={type.heading}>Hi, {state.user.name}</Text>
          <Text style={type.muted}>{state.user.email}</Text>
          {error ? <Notice tone="error">{error}</Notice> : null}
          <Button label="Log out" variant="outline" busy={busy} onPress={() => void logout()} />
        </>
      )}
      <Button label="Check connection" variant="outline" onPress={() => router.push("/connection")} />
      <Button label="Abii animation test" variant="outline" onPress={() => router.push("/abii")} />
    </Screen>
  );
}
