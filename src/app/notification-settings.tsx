import { router } from "expo-router";
import { useState } from "react";
import { StyleSheet, Switch, Text, View } from "react-native";
import { useSession } from "@/auth/session";
import { Card } from "@/components/card";
import { Rise } from "@/components/entrance";
import { Field } from "@/components/form";
import { AnimatedFormScreen } from "@/components/form-screen";
import { Hero } from "@/components/hero";
import { Icon } from "@/components/icon";
import { isPending, Loaded } from "@/components/loaded";
import { PageSkeleton } from "@/components/page-skeleton";
import { Button, Notice } from "@/components/ui";
import { fullTime, GROUPS, isStudyTime, readPreferences, SETTINGS, settingsPatch, typedTime, type Preferences } from "@/notifications/preferences";
import { useResource, useSubmit } from "@/subjects/data";
import { colors, sizes, spacing, type } from "@/theme";

export default function NotificationSettingsScreen() {
  const preferences = useResource<{ preferences: Preferences }>("/api/notifications/preferences");
  const profile = useResource<{ settings: { studyTimezone?: string } }>("/api/mobile/profile");

  if (isPending([preferences, profile])) return <PageSkeleton variant="form" back />;

  return (
    <AnimatedFormScreen hero={<Hero eyebrow="Your preferences" title="Notification settings." description="Choose what Abii tells you about." mood="hero-settings" back={{ label: "Back", onPress: () => router.back() }} />}>
      <Loaded resources={[preferences, profile]} ownBlocks>
        {() => <Choices data={preferences.data!} timezone={profile.data!.settings.studyTimezone ?? "Asia/Manila"} />}
      </Loaded>
    </AnimatedFormScreen>
  );
}

function Choices({ data, timezone }: { data: { preferences: Preferences }; timezone: string }) {
  const { request } = useSession();
  const submit = useSubmit();
  // What this screen saved last; the draft stays when saving fails.
  const [saved, setSaved] = useState<Preferences>();
  const [draft, setDraft] = useState<Preferences>();

  let loaded: Preferences;
  try {
    loaded = saved ?? readPreferences(data);
  } catch (error) {
    return <Notice tone="error">{(error as Error).message}</Notice>;
  }
  const values = draft ?? loaded;
  const time = values.dailyStudyTime ?? "";
  const missingTime = values.daily_study_reminder && !isStudyTime(fullTime(time));
  const patch = settingsPatch(loaded, { ...values, dailyStudyTime: fullTime(time) || null });
  const dirty = Object.keys(patch).length > 0;
  const change = (next: Partial<Preferences>) => setDraft({ ...values, ...next });

  const save = () => submit.run(async () => {
    setSaved(readPreferences(await request("/api/notifications/preferences", { method: "PATCH", body: patch })));
    setDraft(undefined);
  }, "Notification preferences saved");

  return (
    <>
      {GROUPS.map((group) => (
        <Rise key={group.title} style={styles.group}>
          <Text style={type.section}>{group.title}</Text>
          <Card>
            {group.types.map((key) => {
              const locked = key === "account_security";
              const { label, description } = SETTINGS[key];
              return (
                <View key={key} style={styles.item}>
                  <View style={styles.row}>
                    <View style={styles.text}>
                      <Text style={type.label}>{label}</Text>
                      <Text style={type.helper}>{description}</Text>
                      {locked ? (
                        <View style={styles.locked}><Icon name="lock" size={14} color={colors.muted} /><Text style={type.helper}>Always enabled</Text></View>
                      ) : null}
                    </View>
                    <Switch accessibilityLabel={label} value={locked || values[key]} disabled={locked || submit.busy} onValueChange={(value) => change({ [key]: value })} trackColor={{ true: colors.primary, false: colors.border }} thumbColor={colors.surface} />
                  </View>
                  {key === "daily_study_reminder" && values.daily_study_reminder ? (
                    <View style={styles.time}>
                      <Field label="Preferred study time" value={time} placeholder="19:30" keyboardType="number-pad" maxLength={5} editable={!submit.busy}
                        onChangeText={(value) => change({ dailyStudyTime: typedTime(value) || null })}
                        onBlur={() => { if (time) change({ dailyStudyTime: fullTime(time) }); }}
                        error={time && missingTime ? "Use 24-hour time, for example 19:30." : undefined} />
                      <Text style={type.helper}>{`24-hour time in your saved study timezone (${timezone}). Delivery is approximate and depends on scheduler availability.`}</Text>
                      {!time ? <Text style={[type.helper, { color: colors.errorText }]}>Enter a preferred time before saving this reminder.</Text> : null}
                    </View>
                  ) : null}
                </View>
              );
            })}
          </Card>
        </Rise>
      ))}
      <Rise style={styles.group}>
        {submit.error ? <Notice tone="error">{submit.error}</Notice> : null}
        <Button label="Save Preferences" busy={submit.busy} disabled={!dirty || missingTime} onPress={() => void save()} />
        <Text style={type.helper}>Changes are saved to your account.</Text>
      </Rise>
    </>
  );
}

const styles = StyleSheet.create({
  group: { gap: spacing.md },
  item: { gap: spacing.md },
  row: { flexDirection: "row", alignItems: "center", gap: spacing.md, minHeight: sizes.touch },
  text: { flex: 1, gap: 2 },
  locked: { flexDirection: "row", alignItems: "center", gap: spacing.xs },
  time: { gap: spacing.sm },
});
