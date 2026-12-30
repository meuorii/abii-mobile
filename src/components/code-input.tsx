import { useState } from "react";
import { StyleSheet, Text, TextInput, View } from "react-native";
import { digits } from "@/auth/logic";
import { colors, fonts, radius, spacing } from "@/theme";

/** Six boxes drawn over one real input, so paste and SMS or email autofill keep working. */
export function CodeInput({ label, value, onChange, disabled = false }: { label: string; value: string; onChange: (value: string) => void; disabled?: boolean }) {
  const [focused, setFocused] = useState(false);
  return (
    <View>
      <View style={styles.row} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
        {Array.from({ length: 6 }, (_, index) => (
          <View key={index} style={[styles.box, focused && index === Math.min(value.length, 5) && styles.active]}>
            <Text style={styles.digit}>{value[index] ?? ""}</Text>
          </View>
        ))}
      </View>
      <TextInput
        style={styles.input}
        accessibilityLabel={label}
        value={value}
        onChangeText={(text) => onChange(digits(text))}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        editable={!disabled}
        keyboardType="number-pad"
        textContentType="oneTimeCode"
        autoComplete="one-time-code"
        caretHidden
      />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", gap: spacing.sm },
  box: { flex: 1, height: 56, borderRadius: 14, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface, alignItems: "center", justifyContent: "center" },
  active: { borderColor: colors.primaryActive, borderWidth: 2, borderRadius: radius.control },
  digit: { fontFamily: fonts.bold, fontSize: 22, color: colors.foreground },
  input: { position: "absolute", top: 0, right: 0, bottom: 0, left: 0, color: "transparent", backgroundColor: "transparent" },
});
