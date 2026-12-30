import { useIsFocused } from "expo-router";
import * as Haptics from "expo-haptics";
import { useEffect, useRef, useState, type ComponentRef, type ReactNode } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useSession } from "@/auth/session";
import { ApiError } from "@/lib/api";
import { useForeground } from "@/mascot/use-motion";
import { playSound } from "@/sounds";
import { answerPayload, autoDelay, feedback, truthJudgment, type Prefs, type Question, type Result } from "@/quiz/logic";
import { KIND_LABELS } from "@/quiz/session";
import { colors, radius, shadows, sizes, spacing, type } from "@/theme";
import { AnswerFeedback } from "./answer-feedback";
import { BottomSheet } from "./bottom-sheet";
import { Field } from "./form";
import { Icon } from "./icon";
import { PressableScale } from "./pressable-scale";
import { Button, Notice } from "./ui";
import { holdForScroll } from "@/mascot/stage";

type Tone = "idle" | "selected" | "correct" | "wrong";
const LOOK: Record<Tone, { background: string; border: string; text: string; tag: string }> = {
  idle: { background: colors.surface, border: "transparent", text: colors.foreground, tag: "" },
  selected: { background: colors.secondarySurface, border: colors.primary, text: colors.foreground, tag: "" },
  correct: { background: colors.successBg, border: "#69CFA5", text: colors.successText, tag: "Correct answer" },
  wrong: { background: colors.errorBg, border: "#F07875", text: colors.errorText, tag: "Your answer" },
};

function Choice({ mark, label, tone, disabled, onPress }: { mark: string; label: string; tone: Tone; disabled: boolean; onPress: () => void }) {
  const look = LOOK[tone];
  return (
    <PressableScale accessibilityRole="radio" accessibilityState={{ checked: tone === "selected", disabled }} accessibilityLabel={`${label}${look.tag ? `. ${look.tag}` : ""}`} disabled={disabled} onPress={onPress}
      style={[styles.choice, { backgroundColor: look.background, borderColor: look.border }]}>
      <View style={styles.mark}><Text style={[type.label, { color: look.text }]}>{mark}</Text></View>
      <Text style={[type.body, styles.grow, { color: look.text }]}>{label}</Text>
      {look.tag ? <Icon name={tone === "correct" ? "check" : "close"} size={18} color={look.text} /> : null}
    </PressableScale>
  );
}

type Hint = { text?: string; left?: number };

type Props = {
  sessionId: string;
  question: Question;
  result?: Result;
  isLast: boolean;
  prefs: Prefs;
  /** Subject, mastery and notices shown above the question. */
  top: ReactNode;
  onDraft: (dirty: boolean) => void;
  onAnswered: (result: Result, mastery?: Record<number, number>) => void;
  onNext: () => void;
  /** True while something else needs attention, so auto next waits. */
  paused: boolean;
  finishing: boolean;
};

/** One question. Mount it with a new key for each attempt. */
export function QuestionCard({ sessionId, question, result, isLast, prefs, top, onDraft, onAnswered, onNext, paused, finishing }: Props) {
  const { request } = useSession();
  const [choice, setChoice] = useState<number | boolean | null>(null);
  const [text, setText] = useState("");
  const [items, setItems] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [hint, setHint] = useState<Hint>({ text: question.hint ?? undefined });
  // Tied to the delay it was counted against, so changing the delay starts over.
  const [ticks, setTicks] = useState({ delay: 0, count: 0 });
  const [guide, setGuide] = useState(false);
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const insets = useSafeAreaInsets();
  const [stay, setStay] = useState(false);
  const sending = useRef(false);
  const focused = useIsFocused();
  const foreground = useForeground();
  const hintPath = `/api/quiz/${sessionId}/hint`;
  const answered = Boolean(result);

  // The allowance, and a hint already revealed for this question.
  useEffect(() => {
    if (!question.hasHint) return;
    let current = true;
    request<{ index: number; hint: string | null; balance: { remaining: number } }>(hintPath)
      .then((data) => { if (current) setHint((old) => ({ text: data.index === question.index ? (data.hint ?? old.text) : old.text, left: data.balance.remaining })); })
      .catch(() => undefined);
    return () => { current = false; };
  }, [hintPath, question.hasHint, question.index, request]);

  const delay = result ? autoDelay(result.correct, prefs.seconds) : 0;
  const elapsed = ticks.delay === delay ? ticks.count : 0;
  const counting = answered && prefs.autoNext && !stay && !paused && !guide && !finishing && focused && foreground && elapsed < delay;
  const next = useRef(onNext);
  useEffect(() => { next.current = onNext; });
  useEffect(() => {
    if (!counting) return;
    const timer = setTimeout(() => {
      setTicks({ delay, count: elapsed + 1 });
      if (elapsed + 1 >= delay) next.current();
    }, 1000);
    return () => clearTimeout(timer);
  }, [counting, elapsed, delay]);

  async function submit(picked: number | boolean | null = choice) {
    const payload = answerPayload(question, picked, text, items);
    if (!payload) return setError(question.type === "identification" ? "Enter your answer before submitting." : question.type === "enumeration-identification" ? "Enter at least one item before submitting." : "Choose an answer before submitting.");
    if (sending.current || answered) return;
    sending.current = true;
    setBusy(true);
    setError("");
    try {
      const data = await request<{ result: Result; mastery?: Record<number, number>; duplicate?: boolean }>(`/api/quiz/${sessionId}/answer`, { method: "POST", body: { questionIndex: question.index, ...payload } });
      void Haptics.notificationAsync(data.result.correct ? Haptics.NotificationFeedbackType.Success : Haptics.NotificationFeedbackType.Error);
      // Sound only for a newly graded answer, never a repeat of a saved one.
      if (!data.duplicate) void playSound(data.result.correct ? "correct" : "wrong");
      onDraft(false);
      setGuide(false);
      scroll.current?.scrollTo({ y: 0, animated: true });
      onAnswered(data.result, data.mastery);
    } catch (cause) {
      setError(cause instanceof ApiError ? cause.message : "We couldn't save that answer. Please try again.");
    } finally {
      sending.current = false;
      setBusy(false);
    }
  }

  async function reveal() {
    setError("");
    try {
      const data = await request<{ hint: string; balance: { remaining: number } }>(hintPath, { method: "POST", body: { questionIndex: question.index } });
      setHint({ text: data.hint, left: data.balance.remaining });
    } catch (cause) {
      setError(cause instanceof ApiError ? cause.message : "Hint unavailable. Try again.");
    }
  }

  function choose(value: number | boolean) {
    if (answered || busy) return;
    setChoice(value);
    setError("");
    onDraft(true);
    if (prefs.autoSubmit) void submit(value);
  }

  const truth = result && question.type === "true-false" ? truthJudgment(result, typeof choice === "boolean" ? choice : null) : null;
  const tone = (value: number | boolean): Tone => {
    if (!result) return value === choice ? "selected" : "idle";
    const right = truth ? truth.expected : result.correctIndex;
    const mine = truth ? truth.submitted : (result.selectedIndex ?? choice);
    return value === right ? "correct" : value === mine ? "wrong" : "idle";
  };
  const shown = result ? feedback(question, result, typeof choice === "boolean" ? choice : null) : null;
  // Before answering the server only sends a guided explanation, so it cannot give the answer away.
  const explanation = result?.gradedExplanation || question.explanation;

  const guideName = result ? "Explanation" : "Guide";
  const typed = question.type === "identification" || question.type === "enumeration-identification";
  // With auto-submit a tap is enough. The button returns if that submit failed.
  const showCheck = typed || !prefs.autoSubmit || (Boolean(error) && choice !== null);

  return (
    <>
      <ScrollView onScroll={holdForScroll} scrollEventThrottle={100} ref={scroll} style={styles.grow} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        {top}
        <View style={styles.question}>
          <Text style={type.eyebrow}>{KIND_LABELS[question.type]}</Text>
          <Text style={styles.prompt} accessibilityRole="header">{question.prompt}</Text>
          {explanation ? (
            <PressableScale accessibilityRole="button" onPress={() => setGuide(true)} style={styles.chip}>
              <Text style={[type.label, { color: colors.onBlush }]}>{`Show ${guideName.toLowerCase()}`}</Text>
            </PressableScale>
          ) : null}
          {result && shown ? <AnswerFeedback correct={result.correct} answer={shown.answer} note={shown.note} /> : null}
          {!result && hint.text ? <View style={styles.hint}><Text style={type.body}>{`Hint: ${hint.text}`}</Text></View> : null}
        </View>

        <View style={styles.answers}>
          {question.type === "true-false" ? (
            <>
              <View style={styles.statement}><Text style={type.helper}>Is this answer correct?</Text><Text style={type.section}>{question.statement}</Text></View>
              <Choice mark="T" label="True" tone={tone(true)} disabled={answered || busy} onPress={() => choose(true)} />
              <Choice mark="F" label="False" tone={tone(false)} disabled={answered || busy} onPress={() => choose(false)} />
            </>
          ) : null}
          {question.options?.map((option, index) => (
            <Choice key={index} mark={"ABCDEFGH"[index] ?? String(index + 1)} label={option.split(/\r?\n/).join(", ")} tone={tone(index)} disabled={answered || busy} onPress={() => choose(index)} />
          ))}
          {question.type === "identification" ? (
            <Field label="Your answer" value={result?.userAnswer ?? text} editable={!answered && !busy} autoCorrect={false} maxLength={500} placeholder="Type your answer" returnKeyType="done"
              onChangeText={(value) => { setText(value); setError(""); onDraft(Boolean(value.trim())); }} onSubmitEditing={() => submit()} />
          ) : null}
          {question.type === "enumeration-identification"
            ? Array.from({ length: question.itemCount ?? 0 }, (_, index) => (
              <Field key={index} label={`Item ${index + 1}`} value={result?.userAnswers?.[index] ?? items[index] ?? ""} editable={!answered && !busy} autoCorrect={false} maxLength={120}
                onChangeText={(value) => {
                  const list = Array.from({ length: question.itemCount ?? 0 }, (_, i) => (i === index ? value : (items[i] ?? "")));
                  setItems(list);
                  setError("");
                  onDraft(list.some((item) => item.trim()));
                }} />
            ))
            : null}
        </View>
      </ScrollView>

      <View style={[styles.bar, { paddingBottom: insets.bottom + spacing.md }]}>
        {error ? <Notice tone="error">{error}</Notice> : null}
        {answered ? (
          <>
            {prefs.autoNext && !stay ? (
              <View style={styles.countdown}>
                <Text style={type.helper}>{`Next in ${Math.max(delay - elapsed, 0)}s`}</Text>
                <View style={styles.track}><View style={[styles.fill, { transform: [{ scaleX: delay ? Math.max(delay - elapsed, 0) / delay : 0 }] }]} /></View>
                <Button label="Stay" variant="ghost" onPress={() => setStay(true)} />
              </View>
            ) : null}
            <Button label={isLast ? "Finish" : "Next question"} busy={finishing} onPress={onNext} />
          </>
        ) : (
          <>
            {!showCheck ? <Text style={[type.helper, styles.center]}>{busy ? "Checking your answer…" : "Tap an answer to submit it"}</Text> : null}
            <View style={styles.actions}>
              {question.hasHint && !hint.text ? (
                <View style={showCheck ? undefined : styles.grow}><Button label={hint.left === undefined ? "Hint" : `Hint (${hint.left})`} variant="secondary" disabled={busy || hint.left === 0} onPress={reveal} /></View>
              ) : null}
              {showCheck ? <View style={styles.grow}><Button label="Check answer" busy={busy} onPress={() => submit()} /></View> : null}
            </View>
          </>
        )}
      </View>

      <BottomSheet visible={guide} title={guideName} onClose={() => setGuide(false)}>
        <Text style={type.body}>{explanation}</Text>
        <Button label="Got it" onPress={() => setGuide(false)} />
      </BottomSheet>
    </>
  );
}

const styles = StyleSheet.create({
  grow: { flex: 1 },
  center: { textAlign: "center" },
  content: { paddingHorizontal: spacing.xl, paddingTop: spacing.lg, paddingBottom: spacing.xl, gap: spacing.xl },
  question: { gap: spacing.sm },
  prompt: { ...type.heading, fontSize: 20, lineHeight: 28 },
  chip: { alignSelf: "flex-start", minHeight: sizes.touch, justifyContent: "center", paddingHorizontal: spacing.lg, borderRadius: radius.pill, backgroundColor: colors.secondarySurface },
  answers: { gap: spacing.md },
  choice: { minHeight: 56, borderRadius: 18, borderWidth: 2, flexDirection: "row", alignItems: "center", gap: spacing.md, paddingHorizontal: spacing.md, paddingVertical: spacing.sm, ...shadows.card },
  mark: { width: 32, height: 32, borderRadius: 10, backgroundColor: colors.background, alignItems: "center", justifyContent: "center" },
  statement: { backgroundColor: colors.surface, borderRadius: radius.card, padding: 20, gap: spacing.sm, ...shadows.card },
  hint: { backgroundColor: colors.warningBg, borderRadius: radius.control, padding: spacing.md },
  bar: { paddingHorizontal: spacing.xl, paddingTop: spacing.md, gap: spacing.sm, borderTopWidth: 1, borderTopColor: colors.border, backgroundColor: colors.background },
  countdown: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  track: { flex: 1, height: 4, borderRadius: radius.pill, backgroundColor: colors.secondarySurface, overflow: "hidden" },
  fill: { height: "100%", backgroundColor: colors.primary, transformOrigin: "left" },
  actions: { flexDirection: "row", gap: spacing.sm },
});
