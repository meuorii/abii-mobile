import { router } from "expo-router";
import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { useSession } from "@/auth/session";
import { Card } from "@/components/card";
import { Hero } from "@/components/hero";
import { TabScreen } from "@/components/tab-screen";
import { Button, Notice } from "@/components/ui";
import { colors, fonts, radius, type } from "@/theme";

export default function ProfileTab() {
  const { state, signOut } = useSession();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const user = state.status === "signedIn" ? state.user : null;

  const logout = async () => {
    setBusy(true);
    setError("");
    try {
      await signOut();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Sign-out could not be confirmed.");
      setBusy(false);
    }
  };

  const avatar = (
    <View style={styles.avatar} accessibilityLabel="Your initial">
      <Text style={styles.initial}>{user?.name.trim().charAt(0).toUpperCase()}</Text>
    </View>
  );

  return (
    <TabScreen hero={<Hero eyebrow="A little about you" title="Your profile, your space." right={avatar} />}>
      <Card>
        <Text style={type.section}>{user?.name}</Text>
        <Text style={type.muted}>{user?.email}</Text>
      </Card>
      {error ? <Notice tone="error">{error}</Notice> : null}
      <Button label="Log out" variant="outline" busy={busy} onPress={() => void logout()} />
      {__DEV__ ? (
        <>
          <Text style={type.helper}>Developer tools (not shown in release builds)</Text>
          <Button label="Components" variant="ghost" onPress={() => router.push("/components")} />
          <Button label="Check connection" variant="ghost" onPress={() => router.push("/connection")} />
          <Button label="Abii animation test" variant="ghost" onPress={() => router.push("/abii")} />
        </>
      ) : null}
    </TabScreen>
  );
}

const styles = StyleSheet.create({
  avatar: { width: 104, height: 104, borderRadius: radius.pill, backgroundColor: colors.surface, alignItems: "center", justifyContent: "center", alignSelf: "center", marginVertical: "auto" },
  initial: { fontFamily: fonts.bold, fontSize: 30, color: colors.onBlush },
});
