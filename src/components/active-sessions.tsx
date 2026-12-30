import { router } from "expo-router";
import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { useSession } from "@/auth/session";
import type { Mode } from "@/quiz/logic";
import { MODE_LABELS } from "@/quiz/session";
import { useSubmit } from "@/subjects/data";
import { colors, radius, shadows, sizes, spacing, type } from "@/theme";
import { PressableScale } from "./pressable-scale";
import { ConfirmSheet } from "./sheets";
import { IconButton, Notice } from "./ui";

export type ActiveSession = { id: string; subjectName: string; topicName: string | null; type: Mode; answeredCount: number; totalQuestions: number; currentRound: number };

/** Unfinished quizzes: tap to continue, or discard. */
export function ActiveSessions({ sessions, onChanged }: { sessions: ActiveSession[]; onChanged: () => Promise<void> }) {
  const { request } = useSession();
  const resume = useSubmit();
  const [discard, setDiscard] = useState<ActiveSession>();

  const open = (session: ActiveSession) => resume.run(async () => {
    await request(`/api/quiz/${session.id}/resume`, { method: "POST" });
    router.push({ pathname: "/quiz/[sessionId]", params: { sessionId: session.id } });
  });

  return (
    <>
      {resume.error ? <Notice tone="error">{resume.error}</Notice> : null}
      {sessions.map((session) => (
        <View key={session.id} style={styles.row}>
          <PressableScale accessibilityRole="button" accessibilityLabel={`Continue ${session.subjectName}`} style={styles.main} onPress={() => open(session)}>
            <Text style={type.label}>{session.subjectName}</Text>
            <Text style={type.helper}>{`${session.topicName ?? "All Topics"} · ${MODE_LABELS[session.type]}`}</Text>
            <Text style={type.helper}>{`${session.answeredCount}/${session.totalQuestions} answered · Round ${session.currentRound}`}</Text>
          </PressableScale>
          <IconButton icon="trash" label={`Discard ${session.subjectName} quiz`} onPress={() => setDiscard(session)} />
        </View>
      ))}
      {discard ? (
        <ConfirmSheet title="Discard this quiz?" message="Answers you already submitted stay in your study history." confirm="Discard" success="Quiz discarded."
          onClose={() => setDiscard(undefined)}
          onConfirm={async () => { await request(`/api/quiz/${discard.id}`, { method: "DELETE" }); await onChanged(); }} />
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: spacing.sm, backgroundColor: colors.surface, borderRadius: radius.select, padding: spacing.lg, ...shadows.card },
  main: { flex: 1, gap: 2, minHeight: sizes.touch },
});
