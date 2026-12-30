import * as Clipboard from "expo-clipboard";
import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { colors, radius, spacing, type } from "@/theme";
import { structuredPrompt } from "@/web/structured-prompt";
import { BottomSheet } from "./bottom-sheet";
import { Card, SelectCard } from "./card";
import { useToast } from "./toast";
import { ToggleRow } from "./toggle-row";
import { Button, Notice } from "./ui";

export type PromptPrefs = { exam: boolean; comprehensive: boolean; hints: boolean; explanations: boolean };
export const DEFAULT_PROMPT: PromptPrefs = { exam: false, comprehensive: false, hints: true, explanations: true };

type PromptProps = { visible: boolean; value: PromptPrefs; change: (value: PromptPrefs) => void; switches: boolean; onCopied: () => void; onClose: () => void };

export function PromptSheet({ visible, value, change, switches, onCopied, onClose }: PromptProps) {
  const toast = useToast();
  const [failed, setFailed] = useState(false);
  const prompt = structuredPrompt(value);
  const close = () => { setFailed(false); onClose(); };

  async function copy() {
    try {
      if (!(await Clipboard.setStringAsync(prompt))) throw new Error("not copied");
      onCopied();
      close();
      toast("success", "Prompt copied");
    } catch {
      onCopied();
      setFailed(true);
    }
  }

  const pair = (selected: boolean, set: (next: boolean) => void, first: [string, string], second: [string, string]) => (
    <View style={styles.pair}>
      <SelectCard compact title={first[0]} description={first[1]} selected={!selected} onPress={() => set(false)} />
      <SelectCard compact title={second[0]} description={second[1]} selected={selected} onPress={() => set(true)} />
    </View>
  );

  return (
    <BottomSheet visible={visible} title="Customize your prompt" description="Choose how your flashcards will be made." onClose={close}
      footer={<><Button label={switches ? "Switch Format and Copy" : "Copy AI Prompt"} icon="copy" onPress={copy} /><Button label="Cancel" variant="ghost" onPress={close} /></>}>
      {failed ? (
        <>
          <Notice tone="error">Clipboard unavailable. Press and hold the text to copy it.</Notice>
          <Text selectable style={styles.prompt}>{prompt}</Text>
        </>
      ) : null}
      <Text style={type.label}>Study style</Text>
      {pair(value.exam, (exam) => change({ ...value, exam }), ["Learn & Remember", "Key facts, terms and concepts."], ["Exam Practice", "Questions like in an exam."])}
      <Text style={type.label}>What to cover</Text>
      {pair(value.comprehensive, (comprehensive) => change({ ...value, comprehensive }), ["My Materials Only", "Only what you provide."], ["Full Topic", "Also fill learning gaps."])}
      <View style={styles.heading}>
        <Text style={type.label}>Learning support</Text>
        <Text style={type.helper}>Questions and answers are always included.</Text>
      </View>
      <Card>
        <ToggleRow label="Hints" value={value.hints} onChange={(hints) => change({ ...value, hints })} />
        <Text style={type.helper}>Short clues when you get stuck.</Text>
        <ToggleRow label="Explanations" value={value.explanations} onChange={(explanations) => change({ ...value, explanations })} />
        <Text style={type.helper}>Simple explanations to help you understand.</Text>
      </Card>
    </BottomSheet>
  );
}

const STEPS = [
  ["Copy the AI prompt", "Choose your study preferences and copy the prompt."],
  ["Create your flashcards", "Paste the prompt in your AI tool and give it your materials."],
  ["Paste into Abii", "Copy the generated cards into the import box."],
  ["Review and save", "Check the questions and answers, then save."],
] as const;

export function ImportHelpSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  return (
    <BottomSheet visible={visible} title="How to import flashcards" description="Turn study materials into flashcards in a few steps." onClose={onClose}
      footer={<Button label="Got it" onPress={onClose} />}>
      {STEPS.map(([title, text], index) => (
        <View key={title} style={styles.step}>
          <View style={styles.number}><Text style={styles.numberText}>{index + 1}</Text></View>
          <View style={styles.grow}>
            <Text style={type.label}>{title}</Text>
            <Text style={type.muted}>{text}</Text>
          </View>
        </View>
      ))}
      <View style={styles.tip}>
        <Text style={type.label}>Quick tip</Text>
        <Text style={type.body}>Keep the generated format unchanged and check the answers before saving.</Text>
      </View>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  pair: { flexDirection: "row", gap: spacing.sm },
  heading: { gap: 2 },
  prompt: { ...type.helper, color: colors.foreground, backgroundColor: colors.surface, borderRadius: radius.control, borderWidth: 1, borderColor: colors.border, padding: spacing.md },
  step: { flexDirection: "row", gap: spacing.md },
  number: { width: 40, height: 40, borderRadius: 14, backgroundColor: colors.secondarySurface, alignItems: "center", justifyContent: "center" },
  numberText: { ...type.label, color: colors.onBlush },
  grow: { flex: 1, gap: 2 },
  tip: { backgroundColor: colors.surfaceHover, borderRadius: radius.select, padding: spacing.lg, gap: spacing.xs },
});
