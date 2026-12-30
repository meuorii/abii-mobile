import { router } from "expo-router";
import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { Card } from "@/components/card";
import { Rise } from "@/components/entrance";
import { AnimatedFormScreen } from "@/components/form-screen";
import { Hero } from "@/components/hero";
import { LinkRow } from "@/components/link-row";
import { isPending, Loaded } from "@/components/loaded";
import { PageSkeleton } from "@/components/page-skeleton";
import { ProgressBar } from "@/components/progress-bar";
import { SegmentedTabs } from "@/components/segmented-tabs";
import { Button } from "@/components/ui";
import { useResource } from "@/subjects/data";
import { spacing, type } from "@/theme";

type Mastery = { id: string; name: string; totalCards: number; mastered: number | null; progress: number | null; completedRequirements: number | null; totalRequirements: number | null };
type Data = {
  summary: { totalReviews: number | null; accuracy: number | null; sessions: number | null; masteredCards: number | null; totalCards: number | null; masteryProgress: number | null; completedRequirements: number | null; totalRequirements: number | null };
  activity: { date: string; sessions: number; cards: number }[] | null;
  subjects: (Mastery & { reviewed: number; accuracy: number | null })[] | null;
  topics: (Mastery & { subjectId: string; subject: string })[] | null;
  challengingCards: { id: string; question: string; subject: string; wrong: number; total: number; wrongRate: number; subjectId: string }[] | null;
  lowerAccuracySubjects: { id: string; name: string; accuracy: number | null }[] | null;
  recentSessions: { id: string; subject: string; type: string; date: string; correct: number; answered: number; accuracy: number | null }[] | null;
};

const percent = (value: number | null) => (value === null ? "—" : `${value}%`);
const openSubject = (subjectId: string) => router.push({ pathname: "/subjects/[subjectId]", params: { subjectId } });

export default function ProgressScreen() {
  const progress = useResource<Data>("/api/mobile/progress/dashboard");
  if (isPending([progress])) return <PageSkeleton variant="progress" back />;

  return (
    <AnimatedFormScreen hero={<Hero eyebrow="Your learning journey" title="See how far you’ve come." description="Track your study habits and mastery." mood="hero-progress" back={{ label: "Profile", onPress: () => router.back() }} />}>
      <Loaded resources={[progress]} ownBlocks>{() => <Report data={progress.data!} />}</Loaded>
    </AnimatedFormScreen>
  );
}

function Metric({ label, value }: { label: string; value: string | number }) {
  return <View style={styles.metric}><Text style={type.helper}>{label}</Text><Text style={type.heading}>{value}</Text></View>;
}

function Report({ data }: { data: Data }) {
  const [days, setDays] = useState("7");
  const [breakdown, setBreakdown] = useState("subjects");
  const [insight, setInsight] = useState("practice");
  const [all, setAll] = useState(false);
  const { summary } = data;
  const recent = (data.activity ?? []).slice(-Number(days));
  const attempts = recent.reduce((sum, day) => sum + day.cards, 0);
  const sessions = recent.reduce((sum, day) => sum + day.sessions, 0);
  const rows = (breakdown === "subjects" ? data.subjects : data.topics) ?? [];

  return (
    <>
      <Rise>
      <Card>
        <Text style={type.section}>Learning Overview</Text>
        <Text style={type.display}>{percent(summary.masteryProgress)}</Text>
        <Text style={type.muted}>Overall mastery</Text>
        <ProgressBar value={summary.masteryProgress ?? 0} label="Overall mastery" />
        <Text style={type.helper}>{summary.totalRequirements ? `${summary.completedRequirements} of ${summary.totalRequirements} learning requirements completed` : "No mastery requirements apply to your library yet."}</Text>
        <View style={styles.metrics}>
          <Metric label="Fully mastered cards" value={summary.masteredCards === null ? "—" : `${summary.masteredCards}/${summary.totalCards}`} />
          <Metric label="Overall accuracy" value={percent(summary.accuracy)} />
        </View>
        <View style={styles.metrics}>
          <Metric label="All answer attempts" value={summary.totalReviews ?? "—"} />
          <Metric label="All sessions" value={summary.sessions ?? "—"} />
        </View>
      </Card>
      </Rise>

      <Rise>
      <Card>
        <Text style={type.section}>Study Activity</Text>
        <SegmentedTabs options={[{ value: "7", label: "7 days" }, { value: "30", label: "30 days" }, { value: "90", label: "90 days" }]} value={days} onChange={setDays} />
        <View style={styles.metrics}>
          <Metric label="Answer attempts" value={data.activity ? attempts : "—"} />
          <Metric label="Completed sessions" value={data.activity ? sessions : "—"} />
        </View>
        {data.activity && !attempts && !sessions ? <Text style={type.helper}>No study activity was recorded in this period.</Text> : null}
      </Card>
      </Rise>

      <View style={styles.section}>
        <Rise style={styles.section}>
        <Text style={type.section}>Learning Breakdown</Text>
        <SegmentedTabs options={[{ value: "subjects", label: "Subjects" }, { value: "topics", label: "Topics" }]} value={breakdown} onChange={(value) => { setBreakdown(value); setAll(false); }} />
        </Rise>
        {(all ? rows : rows.slice(0, 5)).map((row) => (
          <Rise key={row.id}>
          <Card>
            <Text style={type.label}>{row.name}</Text>
            <Text style={type.helper}>{[("subject" in row ? row.subject : ""), `${row.totalCards} flashcards`, `${row.mastered ?? "—"} mastered`, "accuracy" in row ? `${percent(row.accuracy)} accuracy` : ""].filter(Boolean).join(" · ")}</Text>
            {row.totalRequirements ? (
              <>
                <ProgressBar value={row.progress ?? 0} label={`${row.name} mastery`} />
                <Text style={type.helper}>{`Mastery ${percent(row.progress)} · ${row.completedRequirements}/${row.totalRequirements} requirements`}</Text>
              </>
            ) : <Text style={type.helper}>No mastery requirements</Text>}
            <Button label={breakdown === "subjects" ? "Open subject" : "Open topic"} variant="ghost"
              onPress={() => ("subjectId" in row ? router.push({ pathname: "/subjects/[subjectId]/topics/[topicId]", params: { subjectId: row.subjectId, topicId: row.id } }) : openSubject(row.id))} />
          </Card>
          </Rise>
        ))}
        {rows.length === 0 ? <Rise><Text style={type.muted}>{breakdown === "subjects" ? "Create a subject and add flashcards to track your learning." : "Create topics in a subject to see their progress here."}</Text></Rise> : null}
        {!all && rows.length > 5 ? <Rise><Button label={`Show all ${rows.length}`} variant="outline" onPress={() => setAll(true)} /></Rise> : null}
      </View>

      <View style={styles.section}>
        <Rise style={styles.section}>
        <Text style={type.section}>Study Insights</Text>
        <SegmentedTabs options={[{ value: "practice", label: "Needs Practice" }, { value: "sessions", label: "Recent Sessions" }]} value={insight} onChange={setInsight} />
        </Rise>
        {insight === "practice" ? (
          <>
            <Rise><Text style={type.label}>Challenging Flashcards</Text></Rise>
            {(data.challengingCards ?? []).map((card) => (
              <Rise key={card.id}><LinkRow title={card.question} description={`${card.subject} · ${card.wrong}/${card.total} incorrect (${card.wrongRate}%)`} onPress={() => openSubject(card.subjectId)} /></Rise>
            ))}
            {!data.challengingCards?.length ? <Rise><Text style={type.muted}>Questions with at least two attempts and a recorded mistake will appear here.</Text></Rise> : null}
            <Rise><Text style={type.label}>Subjects to Revisit</Text></Rise>
            {(data.lowerAccuracySubjects ?? []).map((subject) => (
              <Rise key={subject.id}><LinkRow title={subject.name} description={`Recorded accuracy ${percent(subject.accuracy)}`} onPress={() => openSubject(subject.id)} /></Rise>
            ))}
            {!data.lowerAccuracySubjects?.length ? <Rise><Text style={type.muted}>More recorded answers are needed before comparing subject accuracy.</Text></Rise> : null}
          </>
        ) : (
          <>
            {(data.recentSessions ?? []).map((session) => (
              <Rise key={session.id}>
              <Card>
                <Text style={type.label}>{session.subject}</Text>
                <Text style={type.helper}>{`${session.type} · ${new Date(session.date).toLocaleDateString()}`}</Text>
                <Text style={type.body}>{`${percent(session.accuracy)} · ${session.correct}/${session.answered} correct`}</Text>
              </Card>
              </Rise>
            ))}
            {!data.recentSessions?.length ? <Rise><Text style={type.muted}>Finish a quiz and your completed session will appear here.</Text></Rise> : null}
          </>
        )}
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  section: { gap: spacing.md },
  metrics: { flexDirection: "row", gap: spacing.md },
  metric: { flex: 1, gap: 2 },
});
