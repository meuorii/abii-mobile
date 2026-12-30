import { Pressable, StyleSheet, Text, View } from "react-native";
import Animated from "react-native-reanimated";
import { appear } from "@/motion";
import { colors, radius, sizes, spacing, type } from "@/theme";
import { CHOICE_LIMIT, REVIEW_TYPES, choiceTextKey, compatibleStandalone, positionDependent, validateChoices, type ChoiceConfig, type ReviewType } from "@/web/flashcard-choices";
import { Card, SelectCard } from "./card";
import { Field } from "./form";
import { Icon } from "./icon";

export const REVIEW_LABELS: Record<ReviewType, string> = { "multiple-choice": "Multiple Choice", identification: "Identification", "true-false": "True or False" };

/** Multiple-choice options and review formats of a standard card. Same rules as the web editor. */
export function ChoiceFields({ value, change, question, answer }: { value: ChoiceConfig; change: (patch: ChoiceConfig) => void; question: string; answer: string }) {
  const custom = value.choiceMode === "custom";
  const requested = value.supportedReviewTypes;
  const alone = compatibleStandalone(question, answer);
  const { error } = validateChoices({ choiceMode: value.choiceMode, customDistractors: custom ? value.customDistractors : undefined, supportedReviewTypes: requested }, { question, answer, flashcardType: "standard" });
  const selected: readonly ReviewType[] = requested ?? (custom ? ["multiple-choice"] : REVIEW_TYPES);
  return (
    <View style={styles.group}>
      <Text style={type.section}>Multiple-choice options</Text>
      <Text style={type.muted}>Choose how answer options are provided during review.</Text>
      <SelectCard title="Automatic Choices" description="Let Abii provide suitable answer options." selected={!custom} onPress={() => change({ choiceMode: "automatic" })} />
      <SelectCard title="Custom Choices" description="Provide your own question-specific choices." selected={custom} onPress={() => change({ choiceMode: "custom" })} />
      {custom ? (
        <Animated.View entering={appear}><Card>
          <Text style={type.helper}>Abii shuffles all four choices during review.</Text>
          <View style={styles.correct}>
            <Text style={[type.eyebrow, { color: colors.successText }]}>Correct answer</Text>
            <Text style={type.body}>{answer.trim() || "Enter an answer above."}</Text>
          </View>
          {[0, 1, 2].map((index) => {
            const distractor = value.customDistractors?.[index] ?? "";
            const key = choiceTextKey(distractor);
            const duplicate = key && (key === choiceTextKey(answer) || value.customDistractors?.some((other, slot) => slot !== index && choiceTextKey(other) === key));
            const issue = !key ? "Enter a distractor." : duplicate ? "Enter a different choice." :
              positionDependent(distractor) ? "Remove references to choice positions." :
              /[\p{Cc}\p{Cs}]/u.test(distractor.trim()) ? "Keep this choice on one line." : undefined;
            return (
              <Field key={index} label={`Distractor ${index + 1}`} value={distractor} maxLength={CHOICE_LIMIT} error={issue}
                onChangeText={(text) => change({ customDistractors: [0, 1, 2].map((slot) => (slot === index ? text : value.customDistractors?.[slot] ?? "")) })} />
            );
          })}
        </Card></Animated.View>
      ) : null}
      {custom || requested ? (
        <Animated.View entering={appear} style={styles.group}>
          <Text style={[type.section, styles.formats]}>Review formats</Text>
          <Text style={type.muted}>{alone ? "Enable standalone formats only if the question makes sense without any displayed choices." : "Revise the question so it stands on its own to enable more formats."}</Text>
          <Card>
            {REVIEW_TYPES.map((item) => {
              const checked = selected.includes(item);
              const locked = item === "multiple-choice" && custom;
              const disabled = locked || (item !== "multiple-choice" && !alone && !checked);
              return (
                <Pressable key={item} accessibilityRole="checkbox" accessibilityState={{ checked, disabled }} disabled={disabled}
                  onPress={() => change({ supportedReviewTypes: REVIEW_TYPES.filter((other) => (other === item ? !checked : selected.includes(other))) })} style={styles.check}>
                  <Checkbox checked={checked} disabled={disabled} />
                  <View style={styles.grow}>
                    <Text style={type.label}>{REVIEW_LABELS[item]}</Text>
                    {locked ? <Text style={type.helper}>Required for Custom Choices</Text> : null}
                  </View>
                </Pressable>
              );
            })}
          </Card>
        </Animated.View>
      ) : null}
      {error ? <Text style={[type.helper, { color: colors.errorText }]} accessibilityLiveRegion="polite">{error}</Text> : null}
    </View>
  );
}

export function Checkbox({ checked, disabled = false }: { checked: boolean; disabled?: boolean }) {
  return (
    <View style={[styles.box, checked && styles.boxOn, disabled && { opacity: 0.55 }]}>
      {checked ? <Icon name="check" size={14} color={colors.primaryForeground} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  group: { gap: spacing.md },
  grow: { flex: 1 },
  formats: { marginTop: spacing.sm },
  correct: { backgroundColor: colors.successBg, borderRadius: radius.control, paddingHorizontal: spacing.md, paddingVertical: spacing.sm, gap: 2 },
  check: { flexDirection: "row", alignItems: "center", gap: spacing.md, minHeight: sizes.touch },
  box: { width: 22, height: 22, borderRadius: 7, borderWidth: 2, borderColor: "#C9B8BE", backgroundColor: colors.surface, alignItems: "center", justifyContent: "center" },
  boxOn: { backgroundColor: colors.primaryActive, borderColor: colors.primaryActive },
});
