import { useState, type ComponentRef, type Ref } from "react";
import { Pressable, StyleSheet, Text, TextInput, View, type TextInputProps } from "react-native";
import Animated from "react-native-reanimated";
import { appear } from "@/motion";
import { colors, fonts, radius, shadows, sizes, spacing, type } from "@/theme";
import { Icon } from "./icon";

type FieldProps = TextInputProps & {
  label: string;
  error?: string;
  /** Small text at the right of the label, such as a counter. */
  note?: string;
  help?: string;
  ref?: Ref<ComponentRef<typeof TextInput>>;
  /** Makes this a password field. The screen owns the state so Abii can react to it. */
  reveal?: { shown: boolean; toggle: () => void };
};

export function Field({ label, error, note, help, reveal, ...input }: FieldProps) {
  const [focused, setFocused] = useState(false);
  return (
    <View style={styles.field}>
      <View style={styles.labelRow}>
        <Text style={[type.label, styles.labelText]}>{label}</Text>
        {note ? <Text style={type.helper}>{note}</Text> : null}
      </View>
      {help ? <Text style={type.helper}>{help}</Text> : null}
      <View>
        <TextInput
          accessibilityLabel={label}
          placeholderTextColor={colors.muted}
          secureTextEntry={reveal ? !reveal.shown : false}
          {...input}
          onFocus={(event) => { setFocused(true); input.onFocus?.(event); }}
          onBlur={(event) => { setFocused(false); input.onBlur?.(event); }}
          style={[styles.input, input.multiline && styles.multiline, reveal && styles.withToggle, focused && styles.focused, error ? styles.invalid : null]}
        />
        {reveal ? (
          <Pressable style={styles.toggle} accessibilityRole="button" accessibilityLabel={reveal.shown ? `Hide ${label.toLowerCase()}` : `Show ${label.toLowerCase()}`} onPress={reveal.toggle}>
            <Icon name={reveal.shown ? "eyeOff" : "eye"} size={20} color={colors.muted} />
          </Pressable>
        ) : null}
      </View>
      {error ? <Animated.Text entering={appear} style={[type.helper, { color: colors.errorText }]} accessibilityLiveRegion="polite">{error}</Animated.Text> : null}
    </View>
  );
}

/** One line: search field, then icon buttons. */
export function SearchToolbar({ placeholder, value, onChangeText, children }: { placeholder: string; value: string; onChangeText: (value: string) => void; children?: React.ReactNode }) {
  return (
    <View style={styles.toolbar}>
      <View style={styles.search}>
        <Icon name="search" size={18} color={colors.muted} />
        <TextInput style={styles.searchInput} accessibilityLabel={placeholder} placeholder={placeholder} placeholderTextColor={colors.muted} value={value} onChangeText={onChangeText} returnKeyType="search" />
      </View>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  field: { gap: spacing.sm },
  labelRow: { flexDirection: "row", alignItems: "baseline", gap: spacing.sm },
  labelText: { flex: 1 },
  input: { minHeight: sizes.control, borderWidth: 1, borderColor: colors.border, borderRadius: radius.control, backgroundColor: colors.surface, paddingHorizontal: spacing.lg, fontFamily: fonts.regular, fontSize: 14, color: colors.foreground },
  multiline: { minHeight: 104, maxHeight: 240, paddingVertical: spacing.md, textAlignVertical: "top" },
  focused: { borderColor: colors.primaryHover, boxShadow: "0 0 0 3px rgba(248,118,156,0.25)" },
  invalid: { borderColor: colors.errorText },
  withToggle: { paddingRight: sizes.touch + spacing.sm },
  toggle: { position: "absolute", right: spacing.xs, top: 0, bottom: 0, width: sizes.touch, alignItems: "center", justifyContent: "center" },
  toolbar: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  search: { flex: 1, minHeight: sizes.control, borderRadius: radius.pill, backgroundColor: colors.surface, flexDirection: "row", alignItems: "center", gap: spacing.sm, paddingHorizontal: spacing.lg, ...shadows.card },
  searchInput: { flex: 1, fontFamily: fonts.regular, fontSize: 14, color: colors.foreground },
});
