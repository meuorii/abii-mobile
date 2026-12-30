import { StyleSheet, Text, View } from "react-native";
import Animated, { FadeInDown, ReduceMotion } from "react-native-reanimated";
import { AbiiMascot, CROP } from "@/mascot/abii-mascot";
import { duration, easeOut } from "@/motion";
import { colors, radius, spacing, type } from "@/theme";
import { Icon } from "./icon";

const enter = FadeInDown.duration(duration.quizFeedback).easing(easeOut).reduceMotion(ReduceMotion.System);

/** Sits right under the question. The panel cuts Abii at three-quarter body, so it never floats. */
export function AnswerFeedback({ correct, answer, note }: { correct: boolean; answer: string; note: string }) {
  const text = correct ? colors.successText : colors.errorText;
  return (
    <Animated.View entering={enter} style={[styles.panel, { backgroundColor: correct ? colors.successBg : colors.errorBg }]} accessibilityLiveRegion="polite">
      <View style={styles.abii}>
        <View style={styles.mascot}><AbiiMascot mood={correct ? "correct" : "wrong"} size={104} viewBox={CROP.feedback} /></View>
      </View>
      <View style={styles.text}>
        <View style={styles.title}>
          <Icon name={correct ? "check" : "close"} size={20} color={text} />
          <Text style={[type.section, { color: text }]}>{correct ? "Correct" : "Not quite"}</Text>
        </View>
        <Text style={[type.body, { color: text }]}>{`The answer is ${answer}.`}</Text>
        {note ? <Text style={[type.helper, { color: text }]}>{note}</Text> : null}
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  panel: { flexDirection: "row", borderRadius: radius.select, overflow: "hidden", minHeight: 80, paddingRight: spacing.lg, gap: spacing.sm },
  abii: { width: 96, alignSelf: "stretch", justifyContent: "flex-end", overflow: "hidden" },
  mascot: { marginBottom: -10, marginLeft: -2 },
  text: { flex: 1, justifyContent: "center", gap: spacing.xs, paddingVertical: spacing.md },
  title: { flexDirection: "row", alignItems: "center", gap: 6 },
});
