import { useEffect, useState } from "react";
import { ActivityIndicator, Text } from "react-native";
import { Button, Notice, Screen } from "@/components/ui";
import { api, apiBaseUrl } from "@/lib/api";
import { colors, type } from "@/theme";

export default function ConnectionScreen() {
  const [result, setResult] = useState<{ ok: boolean; message: string } | null>(null);

  // Each attempt number runs one check. Results are set only after the request ends.
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let current = true;
    const show = (ok: boolean, message: string) => current && setResult({ ok, message });
    api("/api/mobile/health").then(
      () => show(true, "The server is reachable."),
      (error) => show(false, error instanceof Error ? error.message : "Something went wrong."),
    );
    return () => {
      current = false;
    };
  }, [attempt]);

  const retry = () => {
    setResult(null);
    setAttempt((value) => value + 1);
  };

  return (
    <Screen>
      <Text style={type.muted}>{apiBaseUrl ?? "No server address set"}</Text>
      {result ? <Notice tone={result.ok ? "success" : "error"}>{result.message}</Notice> : <ActivityIndicator color={colors.primary} accessibilityLabel="Checking the connection" />}
      <Button label="Retry" variant="outline" busy={!result} onPress={retry} />
    </Screen>
  );
}
