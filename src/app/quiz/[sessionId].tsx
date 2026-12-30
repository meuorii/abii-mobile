import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { BackHandler, KeyboardAvoidingView, StyleSheet, Text, View } from "react-native";
import Animated from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useSession } from "@/auth/session";
import { BottomSheet } from "@/components/bottom-sheet";
import { Loaded } from "@/components/loaded";
import { PageSkeleton } from "@/components/page-skeleton";
import { PressableScale } from "@/components/pressable-scale";
import { Icon, type IconName } from "@/components/icon";
import { QuestionCard } from "@/components/question-card";
import { QuizResults } from "@/components/quiz-results";
import { SegmentedTabs } from "@/components/segmented-tabs";
import { ConfirmSheet } from "@/components/sheets";
import { ToggleRow } from "@/components/toggle-row";
import { Button, Notice } from "@/components/ui";
import { ApiError } from "@/lib/api";
import { appear, cssEaseOut, duration } from "@/motion";
import { firstUnanswered, roundProgress, SECONDS, type Prefs, type Result } from "@/quiz/logic";
import { usePrefs } from "@/quiz/prefs";
import type { Session } from "@/quiz/session";
import { playSound, useSoundsEnabled } from "@/sounds";
import { colors, radius, shadows, sizes, spacing, type } from "@/theme";

export default function QuizScreen() {
  const { sessionId } = useLocalSearchParams<{ sessionId: string }>();
  return <Quiz key={sessionId} sessionId={sessionId} />;
}

function Quiz({ sessionId }: { sessionId: string }) {
  const { request } = useSession();
  const insets = useSafeAreaInsets();
  const [session, setSession] = useState<Session>();
  const [error, setError] = useState<ApiError>();
  const [attempt, setAttempt] = useState(0);
  const [prefs, setPrefs] = usePrefs();

  // Read once. A refetch while answering would move the question underneath the learner.
  useEffect(() => {
    let current = true;
    request<{ session: Session }>(`/api/quiz/${sessionId}/finish`)
      .then((data) => { if (current) { setSession(data.session); setError(undefined); } })
      .catch((cause) => { if (current) setError(cause instanceof ApiError ? cause : new ApiError("Something went wrong.", -1)); });
    return () => { current = false; };
  }, [sessionId, request, attempt]);

  if (!session && !error) return <PageSkeleton variant="quiz" />;
  if (!session) {
    return (
      <View style={[styles.screen, styles.content, { paddingTop: insets.top + spacing.xl }]}>
        <Round icon="close" label="Exit quiz" onPress={() => router.back()} />
        <Loaded resources={[{ data: session, error, reload: () => setAttempt((value) => value + 1) }]}>{() => null}</Loaded>
      </View>
    );
  }
  if (session.status === "completed") return <QuizResults session={session} />;
  return <Play session={session} onSession={setSession} prefs={prefs} onPrefs={setPrefs} />;
}

function Round({ icon, label, onPress }: { icon: IconName; label: string; onPress: () => void }) {
  return (
    <PressableScale accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={styles.close}>
      <Icon name={icon} size={20} />
    </PressableScale>
  );
}

function Play({ session, onSession, prefs, onPrefs }: { session: Session; onSession: (session: Session) => void; prefs: Prefs; onPrefs: (change: Partial<Prefs>) => void }) {
  const { request } = useSession();
  const insets = useSafeAreaInsets();
  const [index, setIndex] = useState(() => firstUnanswered(session.questions, session.results));
  const [finishing, setFinishing] = useState(false);
  const [error, setError] = useState("");
  const [round, setRound] = useState("");
  const [leaving, setLeaving] = useState(false);
  const dirty = useRef(false);
  const busy = useRef(false);
  const [settings, setSettings] = useState(false);
  const [sounds, setSounds] = useSoundsEnabled();

  const question = session.questions[index]!;
  const result = session.results[question.index];
  const progress = roundProgress(session.questions, session.results, question);
  const streak = Math.min(session.mastery[question.cardIndex] ?? 0, session.masteryTarget);

  // Android back asks first when an answer is chosen but not submitted.
  const unsent = () => dirty.current && !result;
  const exit = () => (unsent() ? setLeaving(true) : router.back());
  useEffect(() => {
    const listener = BackHandler.addEventListener("hardwareBackPress", () => {
      if (!unsent()) return false;
      setLeaving(true);
      return true;
    });
    return () => listener.remove();
  });

  function answered(graded: Result, mastery?: Record<number, number>) {
    onSession({ ...session, results: { ...session.results, [question!.index]: graded }, mastery: mastery ?? session.mastery });
  }

  async function next() {
    if (busy.current || !result) return;
    setRound("");
    setError("");
    if (index < session.questions.length - 1) {
      setIndex(index + 1);
      return;
    }
    busy.current = true;
    setFinishing(true);
    try {
      const data = await request<{ session?: Session; retry?: boolean; transitioned?: boolean }>(`/api/quiz/${session.id}/finish`, { method: "POST", timeout: 30000 });
      if (!data.session) throw new ApiError("We could not finish this review. Please try again.", -1);
      if (data.retry) {
        const first = firstUnanswered(data.session.questions, data.session.results);
        setIndex(first);
        setRound(`Round ${data.session.questions[first]?.round ?? 2}: keep building your mastery. These cards need a little more practice.`);
      }
      // Only when this request is the one that completed the quiz, like the web app.
      if (data.transitioned && data.session.status === "completed" && data.session.summary) void playSound("complete");
      onSession(data.session);
    } catch (cause) {
      setError(cause instanceof ApiError ? cause.message : "We could not finish this review. Please try again.");
    } finally {
      busy.current = false;
      setFinishing(false);
    }
  }

  return (
    <KeyboardAvoidingView style={styles.screen} behavior="padding">
      <View style={[styles.header, { paddingTop: insets.top + spacing.sm }]}>
        <Round icon="close" label="Exit quiz" onPress={exit} />
        <View style={styles.track} accessibilityRole="progressbar" accessibilityLabel={`Question ${progress.position} of ${progress.total}`}>
          <Animated.View style={[styles.fill, { transform: [{ scaleX: progress.total ? progress.answered / progress.total : 0 }], transitionProperty: "transform", transitionDuration: duration.progress, transitionTimingFunction: cssEaseOut }]} />
        </View>
        <Text style={type.helper}>{`${progress.position}/${progress.total}`}</Text>
        <Round icon="sliders" label="Quiz settings" onPress={() => setSettings(true)} />
      </View>
      {/* Each question fades in; the fade never holds back a tap. */}
      <Animated.View key={`${question.index}-${question.round}`} entering={appear} style={styles.grow}>
      <QuestionCard
        sessionId={session.id} question={question} result={result} isLast={index >= session.questions.length - 1}
        prefs={prefs} onDraft={(value) => { dirty.current = value; }} onAnswered={answered} onNext={next}
        paused={leaving || settings || Boolean(error)} finishing={finishing}
        top={
          <>
            <View style={styles.meta}>
              <Text style={[type.helper, styles.grow]} numberOfLines={1}>{`${session.subjectName}${progress.round > 1 ? ` · Round ${progress.round}` : ""}`}</Text>
              <View style={styles.dots} accessibilityLabel={`Mastery ${streak} of ${session.masteryTarget}`}>
                <Text style={type.helper}>Mastery</Text>
                {Array.from({ length: session.masteryTarget }, (_, dot) => <View key={dot} style={[styles.dot, dot < streak && styles.dotOn]} />)}
              </View>
            </View>
            {round ? <Notice tone="success">{round}</Notice> : null}
            {error ? <Notice tone="error">{error}</Notice> : null}
          </>
        }
      />
      </Animated.View>
      <BottomSheet visible={settings} title="Quiz settings" onClose={() => setSettings(false)}>
        <ToggleRow label="Auto-submit" value={prefs.autoSubmit} onChange={(autoSubmit) => onPrefs({ autoSubmit })} />
        <ToggleRow label="Auto-next" value={prefs.autoNext} onChange={(autoNext) => onPrefs({ autoNext })} />
        {prefs.autoNext ? (
          <View style={styles.delay}>
            <Text style={type.label}>Next question after</Text>
            <SegmentedTabs options={SECONDS.map((value) => ({ value: String(value), label: `${value}s` }))} value={String(prefs.seconds)} onChange={(value) => onPrefs({ seconds: Number(value) })} />
            <Text style={type.helper}>Wrong answers stay twice as long.</Text>
          </View>
        ) : null}
        <ToggleRow label="Sound effects" value={sounds} onChange={setSounds} />
        <Button label="Done" onPress={() => setSettings(false)} />
      </BottomSheet>
      {leaving ? (
        <ConfirmSheet title="Leave this quiz?" message="Your saved answers are kept. The answer you have not submitted is discarded." confirm="Leave" success="Progress saved." haptic={false}
          onClose={() => setLeaving(false)} onConfirm={async () => { router.back(); }} />
      ) : null}
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { paddingHorizontal: spacing.xl, gap: spacing.md },
  grow: { flex: 1 },
  header: { flexDirection: "row", alignItems: "center", gap: spacing.md, paddingHorizontal: spacing.xl },
  close: { width: sizes.touch, height: sizes.touch, borderRadius: radius.pill, backgroundColor: colors.surface, alignItems: "center", justifyContent: "center", ...shadows.card },
  track: { flex: 1, height: 8, borderRadius: radius.pill, backgroundColor: colors.secondarySurface, overflow: "hidden" },
  fill: { height: "100%", backgroundColor: colors.primary, transformOrigin: "left" },
  meta: { flexDirection: "row", alignItems: "center", gap: spacing.md },
  dots: { flexDirection: "row", alignItems: "center", gap: spacing.xs },
  dot: { width: 8, height: 8, borderRadius: radius.pill, backgroundColor: colors.border },
  dotOn: { backgroundColor: colors.primary },
  delay: { gap: spacing.sm },
});
