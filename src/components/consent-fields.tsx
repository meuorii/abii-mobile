import { Linking, Pressable, StyleSheet, Text, View } from "react-native";
import type { Consent, FieldErrors } from "@/auth/logic";
import { assetUrl } from "@/lib/api";
import { colors, radius, sizes, spacing, type } from "@/theme";
import { Checkbox } from "./choice-fields";

const AGES = [["13-17", "13 to 17"], ["18+", "18 or older"]] as const;
const open = (path: string) => void Linking.openURL(assetUrl(path));

function Problem({ message }: { message?: string }) {
  return message ? <Text style={[type.helper, { color: colors.errorText }]} accessibilityLiveRegion="polite">{message}</Text> : null;
}

function Box({ label, checked, onPress }: { label: string; checked: boolean; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="checkbox" accessibilityLabel={label} accessibilityState={{ checked }} onPress={onPress} style={styles.box}>
      <Checkbox checked={checked} />
    </Pressable>
  );
}

export function ConsentFields({ value, change, errors }: { value: Consent; change: (value: Consent) => void; errors: FieldErrors }) {
  const agree = () => change({ ...value, acceptTerms: !value.acceptTerms });
  const allow = () => change({ ...value, guardianConfirmed: !value.guardianConfirmed });
  return (
    <View style={styles.group}>
      <Text style={type.label}>How old are you?</Text>
      <View style={styles.ages}>
        {AGES.map(([group, label]) => (
          <Pressable key={group} accessibilityRole="radio" accessibilityState={{ checked: value.ageGroup === group }} onPress={() => change({ ...value, ageGroup: group, guardianConfirmed: false })} style={[styles.age, value.ageGroup === group && styles.ageOn]}>
            <Text style={type.label}>{label}</Text>
          </Pressable>
        ))}
      </View>
      <Problem message={errors.ageGroup} />
      {value.ageGroup === "13-17" ? (
        <View style={styles.row}>
          <Box label="My parent or guardian allows me to use Abii." checked={value.guardianConfirmed} onPress={allow} />
          <Text style={[type.body, styles.label]} onPress={allow}>My parent or guardian allows me to use Abii.</Text>
        </View>
      ) : null}
      <Problem message={errors.guardianConfirmed} />
      <View style={styles.row}>
        <Box label="I agree to the Terms and Privacy Policy." checked={value.acceptTerms} onPress={agree} />
        <Text style={[type.body, styles.label]} onPress={agree}>
          I agree to the <Text style={styles.link} accessibilityRole="link" onPress={() => open("/terms")}>Terms</Text> and <Text style={styles.link} accessibilityRole="link" onPress={() => open("/privacy")}>Privacy Policy</Text>.
        </Text>
      </View>
      <Problem message={errors.acceptTerms} />
    </View>
  );
}

const styles = StyleSheet.create({
  group: { gap: spacing.md },
  ages: { flexDirection: "row", gap: spacing.md },
  age: { flex: 1, minHeight: sizes.control, alignItems: "center", justifyContent: "center", borderWidth: 2, borderColor: colors.border, borderRadius: radius.control, backgroundColor: colors.surface },
  ageOn: { borderColor: colors.primary, backgroundColor: colors.surfaceHover },
  row: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  box: { width: sizes.touch, height: sizes.touch, alignItems: "center", justifyContent: "center" },
  label: { flex: 1 },
  link: { color: colors.onBlush, textDecorationLine: "underline" },
});
