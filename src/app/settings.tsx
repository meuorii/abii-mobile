import { router } from "expo-router";
import { useState } from "react";
import { StyleSheet, Text } from "react-native";
import { useSession } from "@/auth/session";
import { BottomSheet } from "@/components/bottom-sheet";
import { Card, SelectCard } from "@/components/card";
import { Field } from "@/components/form";
import { Rise } from "@/components/entrance";
import { AnimatedFormScreen } from "@/components/form-screen";
import { Hero } from "@/components/hero";
import { LinkRow } from "@/components/link-row";
import { isPending, Loaded } from "@/components/loaded";
import { PageSkeleton } from "@/components/page-skeleton";
import { ConfirmSheet, SelectField } from "@/components/sheets";
import { ToggleRow } from "@/components/toggle-row";
import { Button, Notice } from "@/components/ui";
import { searchTimezones, validTarget } from "@/profile/logic";
import { fallbackTimezones } from "@/profile/timezones";
import { useSoundsEnabled } from "@/sounds";
import { useResource, useSubmit } from "@/subjects/data";
import { spacing, type } from "@/theme";
import { useOnboarding } from "@/onboarding/provider";

type Settings = { targetSubjects?: number; defaultLandingPage?: string; subjectLayout?: "grid" | "list"; studyTimezone?: string };
const LANDING = [["/dashboard", "Dashboard"], ["/subjects", "My Subjects"], ["/review", "Review"], ["/progress", "Progress"]].map(([value, label]) => ({ value: value!, label: label! }));
const ZONES = ["UTC", ...fallbackTimezones];

export default function SettingsScreen() {
  const profile = useResource<{ settings: Settings }>("/api/mobile/profile");

  if (isPending([profile])) return <PageSkeleton variant="form" back />;

  return (
    <AnimatedFormScreen hero={<Hero eyebrow="Your preferences" title="Make Abii feel like yours." description="Personalize your study experience." mood="hero-settings" back={{ label: "Profile", onPress: () => router.back() }} />}>
      <Loaded resources={[profile]} ownBlocks>
        {() => <Preferences saved={profile.data!.settings} onSaved={profile.reload} />}
      </Loaded>
    </AnimatedFormScreen>
  );
}

function Preferences({ saved, onSaved }: { saved: Settings; onSaved: () => Promise<void> }) {
  const { request } = useSession();
  const submit = useSubmit();
  const initial = { target: String(saved.targetSubjects ?? 5), landing: saved.defaultLandingPage ?? "/dashboard", timezone: saved.studyTimezone ?? "Asia/Manila" };
  const [draft, setDraft] = useState(initial);
  const [picking, setPicking] = useState(false);
  const [query, setQuery] = useState("");
  const [removal, setRemoval] = useState<"history" | "materials">();
  const set = (key: keyof typeof initial) => (value: string) => setDraft((current) => ({ ...current, [key]: value }));
  const dirty = draft.target !== initial.target || draft.landing !== initial.landing || draft.timezone !== initial.timezone;
  const matches = searchTimezones(ZONES, query);
  const closePicker = () => { setPicking(false); setQuery(""); };

  const save = () => submit.run(async () => {
    await request("/api/settings", {
      method: "PATCH",
      body: { targetSubjects: Number(draft.target), defaultLandingPage: draft.landing, subjectLayout: saved.subjectLayout ?? "grid", studyTimezone: draft.timezone },
    });
    await onSaved();
  }, "Study preferences saved.");

  return (
    <>
      <Rise>
      <Card>
        <Text style={type.section}>Study Preferences</Text>
        <Field label="Target number of subjects" value={draft.target} onChangeText={set("target")} keyboardType="number-pad" maxLength={3}
          error={validTarget(draft.target) ? undefined : "Enter a whole number from 1 to 100."} />
        <SelectField label="Default landing page" value={draft.landing} placeholder="Dashboard" options={LANDING} onChange={set("landing")} />
        <Text style={type.helper}>Used when you sign in on the web.</Text>
        <LinkRow title="Study timezone" description={draft.timezone} onPress={() => setPicking(true)} />
        {submit.error ? <Notice tone="error">{submit.error}</Notice> : null}
        <Button label="Save Preferences" busy={submit.busy} disabled={!dirty || !validTarget(draft.target)} onPress={() => void save()} />
      </Card>
      </Rise>

      <Rise><SoundCard /></Rise>

      {__DEV__ ? <Rise><ReplayOnboarding /></Rise> : null}

      <Rise><LinkRow icon="bell" title="Notifications" description="Choose what Abii tells you about" onPress={() => router.push("/notification-settings")} /></Rise>

      <Rise style={styles.section}>
        <Text style={type.section}>Danger Zone</Text>
        <Text style={type.muted}>These actions remove saved study information and cannot be undone.</Text>
        <LinkRow icon="trash" title="Clear Study History" description="Removes review records and completed quizzes. Your materials and badges remain." onPress={() => setRemoval("history")} />
        <LinkRow icon="trash" title="Delete Study Materials" description="Removes subjects, folders, topics and flashcards. Your account and badges remain." onPress={() => setRemoval("materials")} />
      </Rise>

      <BottomSheet visible={picking} title="Study timezone" onClose={closePicker}>
        <Field label="Search city or region" value={query} onChangeText={setQuery} autoCorrect={false} />
        {matches.slice(0, 30).map((zone) => (
          <SelectCard key={zone} title={zone.replaceAll("_", " ")} selected={zone === draft.timezone} onPress={() => { set("timezone")(zone); closePicker(); }} />
        ))}
        {matches.length > 30 ? <Text style={type.helper}>Type to narrow the list.</Text> : null}
        {matches.length === 0 ? <Text style={type.muted}>No matching time zone.</Text> : null}
      </BottomSheet>

      {removal ? (
        <ConfirmSheet
          title={removal === "history" ? "Clear Study History?" : "Delete Study Materials?"}
          message={removal === "history" ? "Review records, completed quizzes and supporting activity are removed. Your study materials and earned badges remain." : "Subjects, folders, topics, flashcards, quiz sessions and review records are removed. Your account, preferences and earned badges remain."}
          confirm={removal === "history" ? "Clear History" : "Delete Materials"}
          success={removal === "history" ? "Study history cleared." : "Study materials deleted."}
          onClose={() => setRemoval(undefined)}
          onConfirm={async () => { await request(`/api/data/${removal}`, { method: "DELETE", timeout: 30000 }); }}
        />
      ) : null}
    </>
  );
}

/** Development only, so onboarding can be watched again. */
function ReplayOnboarding() {
  const { reset } = useOnboarding();
  const [done, setDone] = useState(false);
  return <LinkRow icon="sparkle" title="Show onboarding again" description={done ? "Done. Log out to watch it." : "Development only"} onPress={() => { reset(); setDone(true); }} />;
}

function SoundCard() {
  const [sounds, setSounds] = useSoundsEnabled();
  return (
    <Card>
      <Text style={type.section}>Sound</Text>
      <ToggleRow label="Sound effects" value={sounds} onChange={setSounds} />
      <Text style={type.helper}>Saved on this phone.</Text>
    </Card>
  );
}

const styles = StyleSheet.create({ section: { gap: spacing.md } });
