import { router, useLocalSearchParams, useNavigation, usePreventRemove } from "expo-router";
import { useCallback, useEffect, useRef, useState, type ComponentRef, type ReactNode, type RefObject } from "react";
import { ScrollView, StyleSheet, Text, TextInput, View, type StyleProp, type ViewStyle } from "react-native";
import Animated from "react-native-reanimated";
import { useSession } from "@/auth/session";
import { ChoiceFields } from "@/components/choice-fields";
import { Disclosure } from "@/components/disclosure";
import { Glide, Stagger } from "@/components/entrance";
import { Field } from "@/components/form";
import { FormScreen } from "@/components/form-screen";
import { Hero } from "@/components/hero";
import { isPending, Loaded } from "@/components/loaded";
import { PageSkeleton } from "@/components/page-skeleton";
import { SegmentedTabs } from "@/components/segmented-tabs";
import { ConfirmSheet, SelectField } from "@/components/sheets";
import { EmptyState } from "@/components/states";
import { useToast } from "@/components/toast";
import { Button, IconButton, Notice } from "@/components/ui";
import { ApiError } from "@/lib/api";
import { appear, glide } from "@/motion";
import { colors, fonts, radius, spacing, type } from "@/theme";
import { useResource, useSubmit } from "@/subjects/data";
import type { Flashcard, Topic } from "@/subjects/types";
import { ENUM_MAX_ITEMS, ENUM_MIN_ITEMS, MAX_ENUM_ANSWER_LENGTH, MAX_ENUM_ITEM_LENGTH } from "@/web/config";
import { createDraft, validateDraft, HINT_LIMIT, QUESTION_LIMIT, STANDARD_ANSWER_LIMIT, type Draft, type DraftField } from "@/web/flashcard-draft";

export default function FlashcardEditor() {
  const { subjectId, topicId, cardId } = useLocalSearchParams<{ subjectId: string; topicId?: string; cardId?: string }>();
  const { request } = useSession();
  const topics = useResource<{ topics: Topic[] }>(`/api/subjects/${subjectId}/topics`);
  const [card, setCard] = useState<Flashcard>();
  const [loadError, setLoadError] = useState<ApiError>();
  const [attempt, setAttempt] = useState(0);
  const scroll = useRef<ScrollRef>(null);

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
    <FormScreen scrollRef={scroll} hero={<Hero eyebrow={cardId ? "Edit flashcard" : "New flashcard"} title="Make it stick." description={cardId ? "Keep your card clear and accurate." : "Turn what you learn into something you remember."} back={{ label: "Back", onPress: () => router.back() }} />}>
      <Loaded resources={resources} ownBlocks>
        {() => <Editor subjectId={subjectId} topics={topics.data?.topics ?? []} initialTopic={topicId} card={card} scroll={scroll} />}
      </Loaded>
    </FormScreen>
  );
}

type ScrollRef = ComponentRef<typeof ScrollView>;
type Register = (field: DraftField, view: ComponentRef<typeof View> | null) => void;

/** A part of the form that an error can scroll to. */
function Block({ register, field, style, children }: { register: Register; field: DraftField; style?: StyleProp<ViewStyle>; children: ReactNode }) {
  return <View ref={(view) => register(field, view)} collapsable={false} style={style}>{children}</View>;
}

type EditorProps = { subjectId: string; topics: Topic[]; initialTopic?: string; card?: Flashcard; scroll: RefObject<ScrollRef | null> };

function Editor({ subjectId, topics, initialTopic, card, scroll }: EditorProps) {
  const { request } = useSession();
  const submit = useSubmit();
  const toast = useToast();
  const navigation = useNavigation();
  const [original] = useState(() => createDraft(card, card ? undefined : initialTopic));
  const [draft, setDraft] = useState(original);
  const [supportOpen, setSupportOpen] = useState(Boolean(original.hint.trim() || original.explanation?.trim()));
  const [problem, setProblem] = useState<{ field?: DraftField; error: string }>();
  const [leave, setLeave] = useState<() => void>();
  const [saved, setSaved] = useState(false);
  // Stable keys, so removing an answer takes away that row and not the last one.
  const [rows, setRows] = useState(() => original.items.map((_, index) => index));
  const nextRow = useRef(original.items.length);
  const blocks = useRef<Partial<Record<DraftField, ComponentRef<typeof View> | null>>>({});
  const register = useCallback<Register>((field, view) => { blocks.current[field] = view; }, []);
  const dirty = JSON.stringify(original) !== JSON.stringify(draft);

  // Covers the back button, the Android back button and the iOS swipe.
  usePreventRemove(dirty && !saved, ({ data }) => { if (!submit.busy) setLeave(() => () => navigation.dispatch(data.action)); });
  useEffect(() => { if (saved) router.back(); }, [saved]);

  if (!topics.length) return <EmptyState title="Add a topic first" message="Flashcards belong to a topic." action={{ label: "Go back", onPress: () => router.back() }} />;

  function change(patch: Partial<Draft>, field?: DraftField) {
    setDraft((current) => ({ ...current, ...patch }));
    if (!problem?.field || problem.field === field || !field) setProblem(undefined);
    submit.reset();
  }

  function reveal(field: DraftField) {
    // Wait one frame so a section that was just opened has its place.
    requestAnimationFrame(() => {
      const inner = scroll.current?.getInnerViewRef();
      if (inner) blocks.current[field]?.measureLayout(inner, (_x, y) => scroll.current?.scrollTo({ y: Math.max(0, y - spacing.xl), animated: true }));
    });
  }

  function addItem() {
    setRows((ids) => [...ids, nextRow.current++]);
    change({ items: [...draft.items, ""] }, "items");
  }

  function removeItem(index: number) {
    setRows((ids) => ids.filter((_, at) => at !== index));
    change({ items: draft.items.filter((_, at) => at !== index) }, "items");
  }

  async function save() {
    const result = validateDraft(draft, topics.map((item) => item.id), card);
    if ("error" in result) {
      setProblem({ field: result.field, error: result.error });
      if (result.field === "hint" || result.field === "explanation") setSupportOpen(true);
      reveal(result.field);
      return;
    }
    setProblem(undefined);
    const path = `/api/subjects/${subjectId}/flashcards${card ? `/${card.id}` : ""}`;
    let reset = false;
    const ok = await submit.run(async () => {
      const data = await request<{ masteryReset?: boolean }>(path, { method: card ? "PATCH" : "POST", body: { ...result.payload, choiceMode: result.payload.choiceMode ?? "automatic" } });
      reset = Boolean(data.masteryReset);
    });
    if (!ok) return;
    const moved = card && card.topicId !== draft.topicId;
    toast("success", `${moved ? "Flashcard moved." : card ? "Flashcard updated." : "Flashcard created."}${reset ? " Review history and mastery were reset because the study material changed." : moved ? " It kept its review history and mastery." : ""}`);
    setSaved(true);
  }

  const errorFor = (field: DraftField) => (problem?.field === field ? problem.error : undefined);
  const count = (text = "") => `${text.length}/${HINT_LIMIT}`;

  return (
    <>
      <Stagger>
      <Block register={register} field="topic">
        <SelectField label="Topic" value={draft.topicId} placeholder="Choose a topic" onChange={(topicId) => change({ topicId }, "topic")} options={topics.map((item) => ({ value: item.id, label: item.name }))} error={errorFor("topic")} />
      </Block>
      <View style={styles.group}>
        <Text style={type.label}>Flashcard type</Text>
        <SegmentedTabs options={[{ value: "standard", label: "Standard" }, { value: "items", label: "Enumeration" }] as const} value={draft.type} onChange={(kind) => change({ type: kind })} />
      </View>
      <Block register={register} field="question">
        <Field label="Front: Question" value={draft.question} onChangeText={(question) => change({ question }, "question")} multiline maxLength={QUESTION_LIMIT} placeholder="Write your question…" error={errorFor("question")} />
      </Block>
      {draft.type === "standard" ? (
        <Block key="answer" register={register} field="answer">
          <Field label="Back: Answer" value={draft.answer} onChangeText={(answer) => change({ answer }, "answer")} multiline maxLength={STANDARD_ANSWER_LIMIT} placeholder="Write your answer…" error={errorFor("answer")} />
        </Block>
      ) : (
        <Block key="items" register={register} field="items" style={styles.group}>
          <View style={styles.row}>
            <Text style={[type.label, styles.grow]}>Back: Answers</Text>
            <Text style={type.helper}>{`${draft.items.length} of ${ENUM_MAX_ITEMS} · ${draft.items.join("\n").length}/${MAX_ENUM_ANSWER_LENGTH}`}</Text>
          </View>
          {draft.items.map((item, index) => (
            <Animated.View key={rows[index]} style={styles.item} entering={appear} layout={glide}>
              <View style={styles.number}><Text style={styles.numberText}>{index + 1}</Text></View>
              <View style={styles.grow}>
                <ItemInput index={index} value={item} onChange={(text) => change({ items: draft.items.map((old, at) => (at === index ? text : old)) }, "items")} />
              </View>
              {draft.items.length > ENUM_MIN_ITEMS ? (
                <IconButton icon="close" label={`Remove answer ${index + 1}`} onPress={() => removeItem(index)} />
              ) : null}
            </Animated.View>
          ))}
          {errorFor("items") ? <Text style={[type.helper, { color: colors.errorText }]} accessibilityLiveRegion="polite">{errorFor("items")}</Text> : null}
          <Animated.View layout={glide}>
            <Button label="Add answer" icon="plus" variant="secondary" disabled={draft.items.length >= ENUM_MAX_ITEMS} onPress={addItem} />
          </Animated.View>
        </Block>
      )}
      {draft.type === "standard" ? (
        <Block register={register} field="choices">
          <ChoiceFields value={draft} change={(patch) => change(patch, "choices")} question={draft.question} answer={draft.answer} />
        </Block>
      ) : null}
      <View style={styles.support}>
        <Disclosure title="Learning support" note="Hint and explanation · Optional" open={supportOpen} onToggle={() => setSupportOpen(!supportOpen)} />
        {supportOpen ? (
          <Animated.View entering={appear} style={styles.support}>
            <Block register={register} field="hint">
              <Field label="Hint" note={count(draft.hint)} help="Provide a short clue without revealing the answer." value={draft.hint} onChangeText={(hint) => change({ hint }, "hint")} multiline error={errorFor("hint")} />
            </Block>
            <Block register={register} field="explanation" style={styles.support}>
              <Field label="Explanation" note={count(draft.explanation)} help="Explain the concept or method. Keep the answer out of pre-answer guidance." value={draft.explanation ?? ""} onChangeText={(explanation) => change({ explanation }, "explanation")} multiline error={errorFor("explanation")} />
              {draft.explanation?.trim() ? (
                <Animated.View entering={appear} style={styles.group}>
                  <Text style={type.label}>Show the explanation</Text>
                  <SegmentedTabs options={[{ value: "guided", label: "Before answering" }, { value: "after-answer", label: "After grading" }] as const} value={draft.explanationMode ?? "after-answer"} onChange={(explanationMode) => change({ explanationMode }, "explanation")} />
                  <Text style={type.helper}>Use after grading if the explanation includes the answer or solution.</Text>
                </Animated.View>
              ) : null}
            </Block>
          </Animated.View>
        ) : null}
      </View>
      {problem ? <Notice tone="error">{problem.error}</Notice> : null}
      {submit.error ? <Notice tone="error">{submit.error}</Notice> : null}
      <Glide><View style={styles.actions}>
        <Button label={card ? "Save Changes" : "Create Flashcard"} busy={submit.busy} onPress={save} />
        <Button label="Cancel" variant="ghost" disabled={submit.busy} onPress={() => router.back()} />
      </View></Glide>
      </Stagger>
      {leave ? <ConfirmSheet title="Discard changes?" message="Your unsaved flashcard draft will be lost if you leave." confirm="Discard Changes" success="Changes discarded." haptic={false} onConfirm={async () => leave()} onClose={() => setLeave(undefined)} /> : null}
    </>
  );
}

function ItemInput({ index, value, onChange }: { index: number; value: string; onChange: (text: string) => void }) {
  return <TextInput style={styles.itemInput} accessibilityLabel={`Answer ${index + 1}`} value={value} onChangeText={onChange} maxLength={MAX_ENUM_ITEM_LENGTH} placeholder="Write an answer…" placeholderTextColor={colors.muted} />;
}

const styles = StyleSheet.create({
  group: { gap: spacing.sm },
  support: { gap: spacing.lg },
  actions: { gap: spacing.xs },
  row: { flexDirection: "row", alignItems: "baseline", gap: spacing.sm },
  grow: { flex: 1 },
  item: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  number: { width: 28, height: 28, borderRadius: radius.pill, backgroundColor: colors.secondarySurface, alignItems: "center", justifyContent: "center" },
  numberText: { ...type.label, fontSize: 13, color: colors.onBlush },
  itemInput: { minHeight: 52, borderWidth: 1, borderColor: colors.border, borderRadius: radius.control, backgroundColor: colors.surface, paddingHorizontal: spacing.lg, fontFamily: fonts.regular, fontSize: 14, color: colors.foreground },
});
