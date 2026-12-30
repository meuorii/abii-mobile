import * as Haptics from "expo-haptics";
import { useState } from "react";
import { Platform, StyleSheet, Text, View } from "react-native";
import { colors, radius, shadows, sizes, spacing, type } from "@/theme";
import { useSubmit } from "@/subjects/data";
import { BottomSheet } from "./bottom-sheet";
import { Field } from "./form";
import { Icon, type IconName } from "./icon";
import { PressableScale } from "./pressable-scale";
import { Button, Notice } from "./ui";

export type Option = { value: string; label: string; icon?: IconName };

function Row({ label, icon, selected, onPress }: { label: string; icon?: IconName; selected?: boolean; onPress: () => void }) {
  return (
    <PressableScale accessibilityRole="button" accessibilityState={{ selected }} onPress={onPress} style={[styles.row, selected && styles.selected]}>
      {icon ? <Icon name={icon} size={20} color={colors.onBlush} /> : null}
      <Text style={[type.label, styles.grow]}>{label}</Text>
      {selected ? <Icon name="check" size={18} color={colors.primaryActive} /> : null}
    </PressableScale>
  );
}

// iOS cannot open the next sheet while this one is still closing.
const NEXT_SHEET_MS = Platform.OS === "ios" ? 350 : 0;

/** Short actions, or a picker when a value is given. Picking closes it first. */
export function ListSheet({ visible, title, options, value, onPick, onClose }: { visible: boolean; title: string; options: Option[]; value?: string; onPick: (value: string) => void; onClose: () => void }) {
  return (
    <BottomSheet visible={visible} title={title} onClose={onClose}>
      {options.map((option) => (
        <Row key={option.value} label={option.label} icon={option.icon} selected={value === option.value} onPress={() => { onClose(); setTimeout(() => onPick(option.value), NEXT_SHEET_MS); }} />
      ))}
    </BottomSheet>
  );
}

/** A field that opens a picker sheet. */
export function SelectField({ label, value, placeholder, options, onChange, error }: { label: string; value: string; placeholder: string; options: Option[]; onChange: (value: string) => void; error?: string }) {
  const [open, setOpen] = useState(false);
  const chosen = options.find((option) => option.value === value);
  return (
    <View style={styles.field}>
      <Text style={type.label}>{label}</Text>
      <PressableScale accessibilityRole="button" accessibilityLabel={`${label}: ${chosen?.label ?? placeholder}`} onPress={() => setOpen(true)} style={styles.select}>
        <Text style={[type.body, styles.grow]} numberOfLines={1}>{chosen?.label ?? placeholder}</Text>
        <Icon name="chevron" size={18} color={colors.muted} />
      </PressableScale>
      {error ? <Text style={[type.helper, { color: colors.errorText }]}>{error}</Text> : null}
      <ListSheet visible={open} title={label} options={options} value={value} onClose={() => setOpen(false)} onPick={onChange} />
    </View>
  );
}

function Footer({ confirm, busy, disabled, danger, onCancel, onConfirm }: { confirm: string; busy: boolean; disabled?: boolean; danger?: boolean; onCancel: () => void; onConfirm: () => void }) {
  return (
    <View style={styles.footer}>
      <View style={styles.grow}><Button label="Cancel" variant="outline" disabled={busy} onPress={onCancel} /></View>
      <View style={styles.grow}><Button label={confirm} variant={danger ? "danger" : "primary"} busy={busy} disabled={disabled} onPress={onConfirm} /></View>
    </View>
  );
}

type NameProps = {
  title: string;
  label: string;
  initial?: string;
  confirm: string;
  success: string;
  /** Adds the optional folder picker of a new subject. */
  folders?: { id: string; name: string }[];
  initialFolder?: string;
  onSave: (name: string, folderId: string | null) => Promise<void>;
  onClose: () => void;
};

/** Mount it only while open, so each opening starts fresh. */
export function NameSheet({ title, label, initial = "", confirm, success, folders, initialFolder = "", onSave, onClose }: NameProps) {
  const [name, setName] = useState(initial);
  const [folder, setFolder] = useState(initialFolder);
  const submit = useSubmit();
  async function save() {
    if (await submit.run(() => onSave(name.trim(), folder || null), success)) onClose();
  }
  return (
    <BottomSheet visible title={title} onClose={() => !submit.busy && onClose()}>
      <Field label={label} value={name} onChangeText={setName} maxLength={100} autoFocus returnKeyType="done" onSubmitEditing={() => name.trim() && save()} />
      {folders ? <SelectField label="Subject Folder (optional)" value={folder} placeholder="No folder" onChange={setFolder} options={[{ value: "", label: "No folder" }, ...folders.map((item) => ({ value: item.id, label: item.name }))]} /> : null}
      {submit.error ? <Notice tone="error">{submit.error}</Notice> : null}
      <Footer confirm={confirm} busy={submit.busy} disabled={!name.trim()} onCancel={onClose} onConfirm={save} />
    </BottomSheet>
  );
}

export function ConfirmSheet({ title, message, confirm, success, onConfirm, onClose, haptic = true }: { haptic?: boolean; title: string; message: string; confirm: string; success: string; onConfirm: () => Promise<void>; onClose: () => void }) {
  const submit = useSubmit();
  async function remove() {
    if (await submit.run(onConfirm, success)) {
      // Never the only feedback: the toast says it too.
      if (haptic) void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
      onClose();
    }
  }
  return (
    <BottomSheet visible title={title} onClose={() => !submit.busy && onClose()}>
      <Text style={type.muted}>{message}</Text>
      {submit.error ? <Notice tone="error">{submit.error}</Notice> : null}
      <Footer confirm={confirm} busy={submit.busy} danger onCancel={onClose} onConfirm={remove} />
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  row: { minHeight: sizes.control, flexDirection: "row", alignItems: "center", gap: spacing.md, paddingHorizontal: spacing.lg, borderRadius: radius.control, backgroundColor: colors.surface, ...shadows.card },
  selected: { backgroundColor: colors.secondarySurface },
  grow: { flex: 1 },
  field: { gap: spacing.sm },
  select: { minHeight: sizes.control, flexDirection: "row", alignItems: "center", gap: spacing.sm, borderWidth: 1, borderColor: colors.border, borderRadius: radius.control, backgroundColor: colors.surface, paddingHorizontal: spacing.lg },
  footer: { flexDirection: "row", gap: spacing.sm },
});
