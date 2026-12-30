import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import Animated from "react-native-reanimated";
import { useSession } from "@/auth/session";
import { Card, SelectCard } from "@/components/card";
import { Glide, Stagger } from "@/components/entrance";
import { FormScreen } from "@/components/form-screen";
import { Hero } from "@/components/hero";
import type { IconName } from "@/components/icon";
import { isPending, Loaded } from "@/components/loaded";
import { PageSkeleton } from "@/components/page-skeleton";
import { SelectField } from "@/components/sheets";
import { EmptyState } from "@/components/states";
import { Button, Notice } from "@/components/ui";
import { availableCount, type Filter, type Mode, type Scope } from "@/quiz/logic";
import { MODE_LABELS } from "@/quiz/session";
import { useResource, useSubmit } from "@/subjects/data";
import { appear } from "@/motion";
import { spacing, type } from "@/theme";

type Counts = Partial<Record<Mode, number>>;
type Material = { id: string; name: string; eligible: Counts; dueEligible?: Counts };
type Setup = { subjects: (Material & { topics: Material[] })[]; allEligible: Counts; allDueEligible: Counts; totalCards: number };

const MODES: { value: Mode; description: string; icon: IconName }[] = [
  { value: "multiple-choice", description: "Choose the correct answer.", icon: "list" },
  { value: "identification", description: "Recall and type it.", icon: "edit" },
  { value: "true-false", description: "Judge the proposed answer.", icon: "check" },
  { value: "random", description: "A mix of all three.", icon: "shuffle" },
];

export default function ReviewSetup() {
  const setup = useResource<Setup>("/api/mobile/review/setup");
  if (isPending([setup])) return <PageSkeleton variant="setup" back />;

  return (
    <FormScreen hero={<Hero eyebrow="Ready?" title="Let’s review!" description="Choose your cards and review mode." mood="hero-review-setup" back={{ label: "Review", onPress: () => router.back() }} />}>
      <Loaded resources={[setup]} ownBlocks>
        {() => (setup.data!.totalCards
          ? <Options setup={setup.data!} />
          : <Stagger><EmptyState title="No flashcards yet" message="Quizzes are built from your own flashcards." action={{ label: "Go to My Subjects", onPress: () => router.dismissTo("/subjects") }} /></Stagger>)}
      </Loaded>
    </FormScreen>
  );
}

function Options({ setup }: { setup: Setup }) {
  const params = useLocalSearchParams<{ subjectId?: string; topicId?: string; filter?: Filter }>();
  const { request } = useSession();
  const submit = useSubmit();
  const [filter, setFilter] = useState<Filter>(params.filter === "due" ? "due" : "all");
  const [scope, setScope] = useState<Scope>(params.topicId ? "topic" : params.subjectId ? "subject" : "all");
  const [subjectId, setSubjectId] = useState(params.subjectId ?? "");
  const [topicId, setTopicId] = useState(params.topicId ?? "");
  const [mode, setMode] = useState<Mode>();

  const subject = setup.subjects.find((item) => item.id === subjectId);
  const count = (value: Mode) => availableCount(setup, { scope, filter, mode: value, subjectId, topicId });
  const available = mode ? count(mode) : null;
  const chosen = count("random") !== null;
  const guidance = !chosen ? "Complete your scope selection to continue."
    : !mode ? "Choose a quiz mode to see eligible questions."
    : available === 0 ? (filter === "due" ? "No cards are due for this mode. Try All available cards." : "No flashcard here can be used in this mode.")
    : "Eligible flashcards are included in random order.";

  async function start() {
    await submit.run(async () => {
      const body = { scope, type: mode, reviewFilter: filter, ...(scope !== "all" ? { subjectId } : {}), ...(scope === "topic" ? { topicId } : {}) };
      const { sessionId } = await request<{ sessionId: string }>("/api/quiz/start", { method: "POST", body, timeout: 30000 });
      router.replace({ pathname: "/quiz/[sessionId]", params: { sessionId } });
    });
  }

  return (
    <Stagger>
      <View style={styles.group}>
        <Text style={type.section}>Review Filter</Text>
        <SelectCard title="All available cards" description="Everything eligible in your scope." icon="cards" selected={filter === "all"} onPress={() => setFilter("all")} />
        <SelectCard title="Due Review" description="Cards ready now." icon="alert" selected={filter === "due"} onPress={() => setFilter("due")} />
      </View>
      <View style={styles.group}>
        <Text style={type.section}>Review Scope</Text>
        <SelectCard title="All Subjects and Topics" selected={scope === "all"} onPress={() => setScope("all")} />
        <SelectCard title="Specific Subject" selected={scope === "subject"} onPress={() => setScope("subject")} />
        <SelectCard title="Specific Topic" selected={scope === "topic"} onPress={() => setScope("topic")} />
        {scope !== "all" ? <Animated.View entering={appear}><SelectField label="Subject" value={subjectId} placeholder="Choose a subject…" options={setup.subjects.map((item) => ({ value: item.id, label: item.name }))} onChange={(value) => { setSubjectId(value); setTopicId(""); }} /></Animated.View> : null}
        {scope === "topic" && subject ? <Animated.View entering={appear}><SelectField label="Topic" value={topicId} placeholder={subject.topics.length ? "Choose a topic…" : "No topics available"} options={subject.topics.map((item) => ({ value: item.id, label: item.name }))} onChange={setTopicId} /></Animated.View> : null}
      </View>
      <View style={styles.group}>
        <Text style={type.section}>Quiz Mode</Text>
        {MODES.map((item) => {
          const eligible = count(item.value);
          return (
            <SelectCard key={item.value} title={MODE_LABELS[item.value]} icon={item.icon} selected={mode === item.value} disabled={eligible === 0}
              description={`${item.description}\n${eligible === null ? "Select scope" : eligible === 0 ? "0 eligible · Unavailable" : `${eligible} eligible`}`}
              onPress={() => setMode(item.value)} />
          );
        })}
      </View>
      <Glide><Card>
        <Text style={type.section}>Quiz Summary</Text>
        <Text style={type.display}>{available ?? "—"}</Text>
        <Text style={type.muted}>{`Eligible questions. ${guidance}`}</Text>
        {submit.error ? <Notice tone="error">{submit.error}</Notice> : null}
        <Button label="Start Quiz" busy={submit.busy} disabled={!mode || !available} onPress={start} />
      </Card></Glide>
    </Stagger>
  );
}

const styles = StyleSheet.create({ group: { gap: spacing.sm } });
