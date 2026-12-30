import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import Animated, { useReducedMotion } from "react-native-reanimated";
import { appear } from "@/motion";
import { colors, radius, sizes, spacing, type } from "@/theme";
import { sheetTilt } from "@/subjects/card-art";
import type { DraftCard } from "@/subjects/types";
import { Checkbox, REVIEW_LABELS } from "./choice-fields";
import { holdMotion, PRESS_DELAY } from "./hold-card";
import { Icon } from "./icon";
import { flashcardStyles } from "./library-cards";

function Detail({ label, value, correct = false }: { label: string; value: string; correct?: boolean }) {
  return (
    <View style={[styles.detail, correct && { backgroundColor: colors.successBg }]}>
      <Text style={[type.eyebrow, styles.detailLabel]}>{label}</Text>
      <Text style={type.body}>{value}</Text>
    </View>
  );
}

type Props = { card: DraftCard; number: number; selected: boolean; usable: boolean; onToggle: () => void };

/** A pasted card before saving, drawn like the stacked flashcard. */
export function ReviewCard({ card, number, selected, usable, onToggle }: Props) {
  const flash = flashcardStyles();
  const [open, setOpen] = useState(false);
  const [pressed, setPressed] = useState(false);
  const [height, setHeight] = useState(0);
  const reduced = useReducedMotion();
  const held = pressed && !reduced;
  const custom = card.choiceMode === "custom";
  const items = card.flashcardType === "items" ? card.answer.split(/[\n\r;,]+/).map((item) => item.trim()).filter(Boolean) : null;
  const note = card.supportIssue ? `Can't be saved: ${card.supportIssue.error} Fix it in your text.` : card.duplicate === "potential" ? "Looks like a card you already have." : "";
  const kind = `${items ? "Enumeration" : "Standard"}${custom ? " · Custom choices" : ""}`;
  const formats = card.supportedReviewTypes?.map((item) => REVIEW_LABELS[item]).join(" · ");
  const hasDetails = Boolean(custom || formats || card.hint || card.explanation);
  const tilt = held ? sheetTilt(height) : 0;

  return (
    <View style={flash.flashBox} onLayout={(event) => setHeight(event.nativeEvent.layout.height)}>
      <Animated.View style={[holdMotion, { transform: [{ scale: held ? 0.98 : 1 }] }]}>
        <Animated.View style={[flash.behind, holdMotion, { transform: [{ translateY: held ? 4 : 0 }, { rotate: `${tilt}deg` }] }]} />
        <Animated.View style={[flash.card, pressed && reduced && flash.tinted, holdMotion, { transform: [{ translateY: held ? -5 : 0 }, { rotate: `${-tilt / 3}deg` }] }]}>
          <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: selected, disabled: !usable }}
            accessibilityLabel={`Card ${number}, ${kind}. ${card.question}. Answer: ${items ? items.join(", ") : card.answer}. ${note}`}
            disabled={!usable} unstable_pressDelay={PRESS_DELAY} onPress={onToggle} onPressIn={() => setPressed(true)} onPressOut={() => setPressed(false)} style={styles.body}>
            <View style={styles.top}>
              <View style={flash.number}><Text style={flash.numberText}>{number}</Text></View>
              <Text style={[type.eyebrow, styles.kind]}>{kind}</Text>
              <Checkbox checked={selected} disabled={!usable} />
            </View>
            <Text style={[type.label, flash.question]}>{card.question}</Text>
            <View style={flash.answer}>
              <Text style={flash.answerLabel}>Answer</Text>
              {items ? items.map((item, index) => <Text key={index} style={type.body}>{`•  ${item}`}</Text>) : <Text style={type.body}>{card.answer}</Text>}
            </View>
            {note ? <Text style={[type.helper, { color: card.supportIssue ? colors.errorText : colors.warningText }]}>{note}</Text> : null}
          </Pressable>
          {hasDetails ? (
            <>
              <Pressable accessibilityRole="button" accessibilityState={{ expanded: open }} onPress={() => setOpen(!open)} style={styles.toggle}>
                <Text style={[type.label, { color: colors.onBlush }]}>{open ? "Hide details" : "Show details"}</Text>
                <Icon name={open ? "up" : "down"} size={16} color={colors.onBlush} />
              </Pressable>
              {open ? (
                <Animated.View entering={appear} style={styles.details}>
                  {custom ? <Detail label="Correct answer" value={card.answer} correct /> : null}
                  {custom && card.customDistractors ? <Detail label="Other choices" value={card.customDistractors.join(" · ")} /> : null}
                  {formats ? <Detail label="Review formats" value={formats} /> : null}
                  {card.hint ? <Detail label="Hint" value={card.hint} /> : null}
                  {card.explanation ? <Detail label={`Explanation · ${card.explanationMode === "guided" ? "Before answering" : "After grading"}`} value={card.explanation} /> : null}
                </Animated.View>
              ) : null}
            </>
          ) : null}
        </Animated.View>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  body: { gap: spacing.md },
  top: { flexDirection: "row", alignItems: "center", gap: spacing.sm, minHeight: 28 },
  kind: { flex: 1 },
  toggle: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, minHeight: sizes.touch },
  details: { gap: spacing.sm },
  detail: { backgroundColor: colors.background, borderRadius: radius.control, paddingHorizontal: spacing.md, paddingVertical: spacing.sm, gap: 2 },
  detailLabel: { fontSize: 11 },
});
