import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { useSession } from "@/auth/session";
import { SelectCard } from "@/components/card";
import { Glide, ListRise, Rise, Stagger } from "@/components/entrance";
import { Field } from "@/components/form";
import { FormScreen } from "@/components/form-screen";
import { Hero } from "@/components/hero";
import { DEFAULT_PROMPT, ImportHelpSheet, PromptSheet } from "@/components/import-sheets";
import { ReviewCard } from "@/components/review-card";
import { Button, IconButton, Notice } from "@/components/ui";
import { colors, radius, spacing, type } from "@/theme";
import { useSubmit } from "@/subjects/data";
import { choosable, saveCards, uuid } from "@/subjects/logic";
import type { Review } from "@/subjects/types";
import { PASTE_CARD_LIMIT } from "@/web/config";

const FORMATS = [
  { value: "structured", title: "Strict Structured", description: "One line per card, from the AI prompt" },
  { value: "enhanced", title: "Enhanced TSV", description: "Question, answer, hint, explanation" },
  { value: "auto", title: "Classic", description: "Question and answer on each line" },
] as const;

export default function PasteImport() {
  const { subjectId, topicId } = useLocalSearchParams<{ subjectId: string; topicId: string }>();
  const { request } = useSession();
  const submit = useSubmit();
  const [text, setText] = useState("");
  const [format, setFormat] = useState<string>("structured");
  const [prompt, setPrompt] = useState(DEFAULT_PROMPT);
  const [sheet, setSheet] = useState<"prompt" | "help">();
  const [review, setReview] = useState<Review>();
  const [selected, setSelected] = useState<string[]>([]);
  // The draft on the server, discarded if the screen is left before saving.
  const draft = useRef<string>(null);
  const base = `/api/mobile/subjects/${subjectId}/topics/${topicId}/import`;

  function discard() {
    const job = draft.current;
    draft.current = null;
    // A draft that can't be discarded expires by itself after a day.
    if (job) void request(`${base}?job=${job}`, { method: "DELETE" }).catch(() => undefined);
  }
  const discardOnLeave = useRef(discard);
  useEffect(() => { discardOnLeave.current = discard; });
  useEffect(() => () => discardOnLeave.current(), []);

  async function preview(excludeInvalid: boolean) {
    const job = uuid();
    await submit.run(async () => {
      const data = await request<{ review: Review }>(`${base}?job=${job}&action=paste`, { method: "POST", body: { text, format, excludeInvalid }, timeout: 60000 });
      draft.current = job;
      setReview(data.review);
      setSelected(choosable(data.review.cards).selected);
    });
  }

  async function save() {
    if (!review || !draft.current) return;
    const saved = await submit.run(async () => {
      const { result } = await request<{ result: { saved: number; skipped: number; failed: number } }>(`${base}?job=${draft.current}&action=save`, { method: "POST", body: { cards: saveCards(review.cards, selected) }, timeout: 110000 });
      if (!result.saved) throw new Error("No flashcards were saved.");
    }, "Flashcards saved.");
    if (saved) {
      draft.current = null;
      router.back();
    }
  }

  const edit = () => { discard(); submit.reset(); setReview(undefined); };
  const allowed = review ? choosable(review.cards).allowed : [];

  return (
    <FormScreen
      hero={<Hero eyebrow="Paste & Import" title={review ? "Check your cards" : "Paste your flashcards"} description={review ? "Make sure everything looks right before saving." : "Turn prepared study materials into flashcards."} back={{ label: review ? "Paste" : "Back", onPress: review ? edit : () => router.back() }} />}
    >
      <Rise>
        <View style={styles.steps} accessibilityLabel={`Step ${review ? 2 : 1} of 3`}>
          {["Paste", "Review", "Save"].map((label, index) => {
            const on = index <= (review ? 1 : 0);
            return (
              <View key={label} style={styles.step}>
                <View style={[styles.bar, on && styles.barOn]} />
                <Text style={[type.eyebrow, !on && { color: colors.muted }]}>{`${index + 1}. ${label}`}</Text>
              </View>
            );
          })}
        </View>
      </Rise>

      {review ? (
        <Stagger key="review">
          <Text style={type.section}>{`${selected.length} selected`}</Text>
          {review.duplicates ? <Text style={type.muted}>{`${review.duplicates} already in this topic were left out.`}</Text> : null}
          {review.skipped ? <Text style={type.muted}>{`${review.skipped} invalid entries were left out.`}</Text> : null}
          {review.cards.map((card, index) => {
            const usable = allowed.includes(card.id);
            const chosen = selected.includes(card.id);
            return (
              <ListRise key={card.id} id={card.id} index={index} glides>
                <ReviewCard card={card} number={index + 1} usable={usable} selected={chosen}
                  onToggle={() => setSelected((ids) => (ids.includes(card.id) ? ids.filter((id) => id !== card.id) : [...ids, card.id]))} />
              </ListRise>
            );
          })}
          {submit.error ? <Notice tone="error">{submit.error}</Notice> : null}
          <Glide><Button label={`Save ${selected.length} ${selected.length === 1 ? "Flashcard" : "Flashcards"}`} busy={submit.busy} disabled={!selected.length} onPress={save} /></Glide>
        </Stagger>
      ) : (
        <>
          <Stagger key="paste">
          <View style={styles.tools}>
            <View style={styles.grow}><Button label="Copy AI Prompt" icon="copy" variant="secondary" onPress={() => setSheet("prompt")} /></View>
            <IconButton icon="help" label="How to import flashcards" onPress={() => setSheet("help")} />
          </View>
          <Field note={`Up to ${PASTE_CARD_LIMIT} cards`} label="Paste questions and answers" value={text} onChangeText={(value) => { setText(value); submit.reset(); }} multiline autoCapitalize="none" autoCorrect={false} placeholder="Paste your flashcards here…" />
          {text ? <Button label="Clear" variant="ghost" onPress={() => { setText(""); submit.reset(); }} /> : null}
          <View style={styles.group}>
            <Text style={type.label}>Format</Text>
            {FORMATS.map((item) => <SelectCard key={item.value} title={item.title} description={item.description} selected={format === item.value} onPress={() => { setFormat(item.value); submit.reset(); }} />)}
          </View>
          {submit.error ? <Notice tone="error">{submit.error}</Notice> : null}
          {submit.error?.includes("explicitly exclude") ? <Button label="Skip invalid entries and continue" variant="secondary" busy={submit.busy} onPress={() => preview(true)} /> : null}
          <Button label="Review Flashcards" busy={submit.busy} disabled={!text.trim()} onPress={() => preview(false)} />
          </Stagger>
          <PromptSheet visible={sheet === "prompt"} value={prompt} change={setPrompt} switches={format !== "structured" && Boolean(text.trim())}
            onCopied={() => { setFormat("structured"); submit.reset(); }} onClose={() => setSheet(undefined)} />
          <ImportHelpSheet visible={sheet === "help"} onClose={() => setSheet(undefined)} />
        </>
      )}
    </FormScreen>
  );
}

const styles = StyleSheet.create({
  steps: { flexDirection: "row", gap: spacing.sm },
  step: { flex: 1, gap: 6 },
  bar: { height: 4, borderRadius: radius.pill, backgroundColor: colors.secondarySurface },
  barOn: { backgroundColor: colors.primary },
  group: { gap: spacing.sm },
  tools: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  grow: { flex: 1 },
});
