import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { useSession } from "@/auth/session";
import { SelectCard } from "@/components/card";
import { Field } from "@/components/form";
import { FormScreen } from "@/components/form-screen";
import { Hero } from "@/components/hero";
import { isPending, Loaded } from "@/components/loaded";
import { PageSkeleton } from "@/components/page-skeleton";
import { SelectField } from "@/components/sheets";
import { EmptyState } from "@/components/states";
import { Button, Notice } from "@/components/ui";
import { ApiError } from "@/lib/api";
import { spacing, type } from "@/theme";
import { useResource, useSubmit } from "@/subjects/data";
import { cardPayload, enumerationText, type CardType } from "@/subjects/logic";
import type { Flashcard, Topic } from "@/subjects/types";

export default function FlashcardEditor() {
  const { subjectId, topicId, cardId } = useLocalSearchParams<{ subjectId: string; topicId?: string; cardId?: string }>();
  const { request } = useSession();
  const topics = useResource<{ topics: Topic[] }>(`/api/subjects/${subjectId}/topics`);
  const [card, setCard] = useState<Flashcard>();
  const [loadError, setLoadError] = useState<ApiError>();
  const [attempt, setAttempt] = useState(0);

  // Read once: a later refetch must not overwrite what is being typed.
  useEffect(() => {
    if (!cardId) return;
    let current = true;
    request<{ card: Flashcard }>(`/api/subjects/${subjectId}/flashcards/${cardId}`)
      .then((data) => { if (current) { setCard(data.card); setLoadError(undefined); } })
      .catch((error) => { if (current) setLoadError(error instanceof ApiError ? error : new ApiError("Something went wrong.", -1)); });
    return () => { current = false; };
  }, [cardId, subjectId, request, attempt]);

  const resources = [topics, ...(cardId ? [{ data: card, error: loadError, reload: () => setAttempt((value) => value + 1) }] : [])];

  if (isPending([...resources])) return <PageSkeleton variant="form" back />;

  return (
    <FormScreen hero={<Hero eyebrow={cardId ? "Edit flashcard" : "New flashcard"} title="Make it stick." description="Turn what you learn into something you remember." back={{ label: "Back", onPress: () => router.back() }} />}>
      <Loaded resources={resources}>
        {() => <Editor subjectId={subjectId} topics={topics.data?.topics ?? []} initialTopic={card?.topicId ?? topicId ?? ""} card={card} />}
      </Loaded>
    </FormScreen>
  );
}

function Editor({ subjectId, topics, initialTopic, card }: { subjectId: string; topics: Topic[]; initialTopic: string; card?: Flashcard }) {
  const { request } = useSession();
  const submit = useSubmit();
  const [kind, setKind] = useState<CardType>(card?.flashcardType ?? "standard");
  const [topic, setTopic] = useState(initialTopic);
  const [question, setQuestion] = useState(card?.question ?? "");
  const [answer, setAnswer] = useState(card ? (card.flashcardType === "items" ? enumerationText(card.answer) : card.answer) : "");
  const [hint, setHint] = useState(card?.hint ?? "");
  const [explanation, setExplanation] = useState(card?.explanation ?? "");
  const [problem, setProblem] = useState<{ field: string; error: string }>();

  if (!topics.length) return <EmptyState title="Add a topic first" message="Flashcards belong to a topic." action={{ label: "Go back", onPress: () => router.back() }} />;

  async function save() {
    const result = cardPayload({ type: kind, question, answer, hint, explanation, topicId: topic }, card);
    if (!result.payload) return setProblem({ field: result.field, error: result.error });
    setProblem(undefined);
    const path = `/api/subjects/${subjectId}/flashcards${card ? `/${card.id}` : ""}`;
    const saved = await submit.run(async () => { await request(path, { method: card ? "PATCH" : "POST", body: result.payload }); }, "Flashcard saved.");
    if (saved) router.back();
  }
  const errorFor = (field: string) => (problem?.field === field ? problem.error : undefined);

  return (
    <>
      <SelectField label="Topic" value={topic} placeholder="Choose a topic" onChange={setTopic} options={topics.map((item) => ({ value: item.id, label: item.name }))} error={errorFor("topic")} />
      <View style={styles.group}>
        <Text style={type.label}>Flashcard type</Text>
        <SelectCard title="Standard" description="One question, one answer" icon="cards" selected={kind === "standard"} onPress={() => setKind("standard")} />
        <SelectCard title="Enumeration" description="A list of items" icon="list" selected={kind === "items"} onPress={() => setKind("items")} />
      </View>
      <Field label="Front: Question" value={question} onChangeText={setQuestion} multiline maxLength={2000} placeholder="Write your question…" error={errorFor("question")} />
      <Field label={kind === "items" ? "Back: Answers, one per line" : "Back: Answer"} value={answer} onChangeText={setAnswer} multiline maxLength={kind === "items" ? 400 : 5000} placeholder={kind === "items" ? "Cell wall\nChloroplast" : "Write your answer…"} error={errorFor("answer")} />
      <Field label="Hint (optional)" value={hint} onChangeText={setHint} multiline maxLength={1000} placeholder="Add a hint" />
      <Field label="Explanation (optional)" value={explanation} onChangeText={setExplanation} multiline maxLength={1000} placeholder="Why is this the answer?" />
      {submit.error ? <Notice tone="error">{submit.error}</Notice> : null}
      <Button label="Save Flashcard" busy={submit.busy} onPress={save} />
    </>
  );
}

const styles = StyleSheet.create({ group: { gap: spacing.sm } });
