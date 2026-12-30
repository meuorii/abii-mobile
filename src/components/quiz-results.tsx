import { router } from "expo-router";
import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { useSession } from "@/auth/session";
import { restartInput, reviewAnswers } from "@/quiz/logic";
import type { Session } from "@/quiz/session";
import { useSubmit } from "@/subjects/data";
import { colors, spacing, type } from "@/theme";
import { Card } from "./card";
import { ListRise, Stagger, Swap } from "./entrance";
import { FormScreen } from "./form-screen";
import { Hero } from "./hero";
import { Icon } from "./icon";
import { SegmentedTabs } from "./segmented-tabs";
import { Button, Notice } from "./ui";

type Show = "all" | "correct" | "incorrect";

export function QuizResults({ session }: { session: Session }) {
  const { request, state } = useSession();
  const submit = useSubmit();
  const [show, setShow] = useState<Show>("all");
  const summary = session.summary;
  const name = state.status === "signedIn" ? state.user.name.split(" ")[0] : "";
  const questions = session.questions.filter((question) => {
    const result = session.results[question.index];
    return result && (show === "all" || result.correct === (show === "correct"));
  });

  async function again() {
    await submit.run(async () => {
      const { sessionId } = await request<{ sessionId: string }>("/api/quiz/start", { method: "POST", body: restartInput(session) });
      router.replace({ pathname: "/quiz/[sessionId]", params: { sessionId } });
    });
  }

  return (
    <FormScreen hero={<Hero eyebrow={name ? `Great effort, ${name}!` : "Great effort!"} title="Another step forward." description="Closer to mastery." mood="results" />}>
      <Stagger>
      {summary ? (
        <Card>
          <Text style={type.section}>Your Quiz Results</Text>
          <Text style={styles.big}>{`${summary.accuracy}%`}</Text>
          <Text style={type.muted}>{`${summary.answered} total answer attempts`}</Text>
          <View style={styles.stats}>
            {([["Correct attempts", summary.correct], ["Incorrect", summary.incorrect], ["First try correct", `${summary.firstTryCorrect}/${summary.cards}`]] as const).map(([label, value]) => (
              <View key={label} style={styles.stat}><Text style={type.section}>{value}</Text><Text style={type.helper}>{label}</Text></View>
            ))}
          </View>
        </Card>
      ) : null}

      <Text style={type.section}>Question Review</Text>
      <SegmentedTabs options={[{ value: "all", label: "All" }, { value: "correct", label: "Correct" }, { value: "incorrect", label: "Incorrect" }]} value={show} onChange={(next: Show) => setShow(next)} />
      <Swap id={show} style={styles.list}>
      {questions.map((question, position) => {
        const result = session.results[question.index]!;
        const answers = reviewAnswers(question, result);
        const color = result.correct ? colors.successText : colors.errorText;
        return (
          <ListRise key={question.index} id={`q-${question.index}`} index={position}><Card>
            <View style={styles.verdict}>
              <Icon name={result.correct ? "check" : "close"} size={16} color={color} />
              <Text style={[type.eyebrow, { color }]}>{result.correct ? "Correct" : "Incorrect"}</Text>
            </View>
            <Text style={type.label}>{question.prompt}</Text>
            {question.statement ? <Text style={type.muted}>{`Statement: ${question.statement.split(/\r?\n/).join(", ")}`}</Text> : null}
            {!result.correct ? <Text style={type.muted}>{`Your answer: ${answers.submitted}`}</Text> : null}
            <Text style={type.muted}>{`Correct answer: ${answers.correct}`}</Text>
          </Card></ListRise>
        );
      })}
      </Swap>

      {submit.error ? <Notice tone="error">{submit.error}</Notice> : null}
      <Text style={type.section}>What’s Next?</Text>
      <Button label="Review Again" busy={submit.busy} onPress={again} />
      {session.subjectId ? <Button label="Study This Subject" variant="secondary" onPress={() => router.dismissTo({ pathname: "/subjects/[subjectId]", params: { subjectId: session.subjectId! } })} /> : null}
      <Button label="Back to Review" variant="outline" onPress={() => router.dismissTo("/review")} />
      </Stagger>
    </FormScreen>
  );
}

const styles = StyleSheet.create({
  list: { gap: 20 },
  big: { ...type.display, fontSize: 48, lineHeight: 54 },
  stats: { flexDirection: "row", gap: spacing.md },
  stat: { flex: 1, gap: 2 },
  verdict: { flexDirection: "row", alignItems: "center", gap: 6 },
});
