import { router } from "expo-router";
import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { useSession } from "@/auth/session";
import { ActiveSessions, type ActiveSession } from "@/components/active-sessions";
import { Card } from "@/components/card";
import { Hero } from "@/components/hero";
import { Icon } from "@/components/icon";
import { isPending, Loaded } from "@/components/loaded";
import { PageSkeleton } from "@/components/page-skeleton";
import { PressableScale } from "@/components/pressable-scale";
import { SegmentedTabs } from "@/components/segmented-tabs";
import { EmptyState } from "@/components/states";
import { TabScreen } from "@/components/tab-screen";
import { Button } from "@/components/ui";
import { useResource } from "@/subjects/data";
import { colors, radius, shadows, sizes, spacing, type } from "@/theme";

type Due = { id: string; subjectId: string; subjectName: string; topicId: string | null; topicName: string | null };
type Practice = { totalCards: number; reviewedToday: number; queue: Due[] };
type Tab = "due" | "continue";

/** The queue grouped the way it is reviewed: by topic, or by subject for cards without one. */
function groups(queue: Due[]) {
  const map = new Map<string, Due & { count: number }>();
  for (const card of queue) {
    const key = card.topicId ?? card.subjectId;
    map.set(key, { ...card, count: (map.get(key)?.count ?? 0) + 1 });
  }
  return [...map.entries()];
}

export default function ReviewTab() {
  const { state } = useSession();
  const practice = useResource<Practice>("/api/mobile/review");
  const active = useResource<{ sessions: ActiveSession[] }>("/api/quiz/active");
  const [tab, setTab] = useState<Tab>("due");
  const name = state.status === "signedIn" ? state.user.name.split(" ")[0] : "";
  const sessions = active.data?.sessions ?? [];

  if (isPending([practice, active])) return <PageSkeleton variant="review" />;

  return (
    <TabScreen hero={<Hero eyebrow={name ? `Keep going, ${name}!` : "Keep going!"} title="A little practice, a little progress." description="One review at a time." mood="hero-review" />}>
      <Card>
        <Text style={type.eyebrow}>Today’s Practice</Text>
        <Text style={type.section}>Ready for your next review?</Text>
        <Text style={type.muted}>{practice.data ? `${practice.data.queue.length} due · ${practice.data.reviewedToday} reviewed today` : "A little practice today makes remembering easier tomorrow."}</Text>
        <Button label="Start Due Review" disabled={!practice.data?.queue.length} onPress={() => router.push({ pathname: "/review-setup", params: { filter: "due" } })} />
        <Button label="Custom Review" variant="ghost" onPress={() => router.push("/review-setup")} />
      </Card>
      <Text style={type.section}>Your review workspace</Text>
      <SegmentedTabs options={[{ value: "due", label: "Due Review Queue" }, { value: "continue", label: `Continue (${sessions.length})` }]} value={tab} onChange={(next: Tab) => setTab(next)} />
      <Loaded resources={[practice, active]}>
        {() => {
          if (tab === "continue") {
            if (!sessions.length) return <EmptyState title="No unfinished quizzes" message="A quiz you leave halfway appears here." />;
            return <ActiveSessions sessions={sessions} onChanged={active.reload} />;
          }
          const due = groups(practice.data?.queue ?? []);
          if (!due.length) return <EmptyState title="Nothing due right now" message={practice.data?.totalCards ? "You’re all caught up. Try a custom review." : "Add flashcards to start reviewing."} />;
          return (
            <>
              {due.map(([key, item]) => (
                <PressableScale key={key} accessibilityRole="button" style={[styles.row, styles.main]}
                  onPress={() => router.push({ pathname: "/review-setup", params: { filter: "due", subjectId: item.subjectId, ...(item.topicId ? { topicId: item.topicId } : {}) } })}>
                  <View style={styles.line}>
                    <View style={styles.grow}>
                      <Text style={type.label}>{item.topicName ?? item.subjectName}</Text>
                      <Text style={type.helper}>{`${item.subjectName} · ${item.count} ${item.count === 1 ? "card" : "cards"} due`}</Text>
                    </View>
                    <Icon name="chevron" size={18} color={colors.muted} />
                  </View>
                </PressableScale>
              ))}
            </>
          );
        }}
      </Loaded>
    </TabScreen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: spacing.sm, backgroundColor: colors.surface, borderRadius: radius.select, padding: spacing.lg, ...shadows.card },
  main: { flex: 1, gap: 2, minHeight: sizes.touch },
  line: { flexDirection: "row", alignItems: "center", gap: spacing.md },
  grow: { flex: 1, gap: 2 },
});
