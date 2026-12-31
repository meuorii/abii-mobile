import * as ImagePicker from "expo-image-picker";
import { router } from "expo-router";
import { useState } from "react";
import { ActivityIndicator, Image, StyleSheet, Text, View } from "react-native";
import { useSession } from "@/auth/session";
import { Card } from "@/components/card";
import { DeleteAccountSheet, PasswordSheet } from "@/components/account-sheets";
import { Field } from "@/components/form";
import { Hero } from "@/components/hero";
import { Icon } from "@/components/icon";
import { LegalLinks } from "@/components/legal-links";
import { LinkRow } from "@/components/link-row";
import { PressableScale } from "@/components/pressable-scale";
import { isPending, Loaded } from "@/components/loaded";
import { PageSkeleton } from "@/components/page-skeleton";
import { ConfirmSheet, ListSheet } from "@/components/sheets";
import { TabScreen } from "@/components/tab-screen";
import { useToast } from "@/components/toast";
import { Button, Notice } from "@/components/ui";
import { ApiError, assetUrl } from "@/lib/api";
import { memberSince, nameProblem, photoUpload } from "@/profile/logic";
import { useResource, useSubmit } from "@/subjects/data";
import { colors, fonts, radius, spacing, type } from "@/theme";

type Data = { profile: { name: string; email: string; createdAt: string; profileImage: string | null } };

export default function ProfileTab() {
  const { state, signOut, request, rename } = useSession();
  const profile = useResource<Data>("/api/mobile/profile");
  const user = state.status === "signedIn" ? state.user : null;
  // Nothing typed yet means the saved name shows.
  const [draft, setDraft] = useState<string>();
  const [sheet, setSheet] = useState<"password" | "delete" | "photo" | "remove">();
  const toast = useToast();
  const save = useSubmit();
  const logout = useSubmit();
  const upload = useSubmit();

  const name = draft ?? user?.name ?? "";
  const photo = profile.data?.profile.profileImage;
  const close = () => setSheet(undefined);

  const saveName = () => save.run(async () => {
    const next = name.trim();
    await request("/api/account/profile", { method: "PATCH", body: { name: next, email: profile.data!.profile.email } });
    rename(next);
    setDraft(undefined);
  }, "Profile updated!");

  // The system picker does the square crop.
  const changePhoto = () => upload.run(async () => {
    const picked = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ["images"], allowsEditing: true, aspect: [1, 1], quality: 0.4, base64: true });
    if (picked.canceled) return;
    const { image, error } = photoUpload(picked.assets[0]?.base64);
    if (!image) throw new ApiError(error!, -1);
    await request("/api/account/profile-picture", { method: "PATCH", body: { image }, timeout: 60000 });
    await profile.reload();
    toast("success", "Profile photo updated!");
  });

  const avatar = (
    <PressableScale style={styles.avatarButton} accessibilityRole="button" accessibilityLabel={photo ? "Change profile photo" : "Add profile photo"} disabled={upload.busy || !profile.data} onPress={() => (photo ? setSheet("photo") : void changePhoto())}>
      <View style={styles.avatar}>
        {photo ? <Image source={{ uri: assetUrl(photo) }} style={styles.photo} /> : <Text style={styles.initial}>{user?.name.trim().charAt(0).toUpperCase()}</Text>}
        {upload.busy ? <View style={styles.busy}><ActivityIndicator color={colors.primaryActive} /></View> : null}
      </View>
      <View style={styles.badge}><Icon name="edit" size={16} color={colors.primaryForeground} /></View>
    </PressableScale>
  );

  if (isPending([profile])) return <PageSkeleton variant="profile" />;

  return (
    <TabScreen hero={<Hero eyebrow="A little about you" title="Your profile, your space." right={avatar} />}>
      {upload.error ? <Notice tone="error">{upload.error}</Notice> : null}
      <Loaded resources={[profile]}>
        {() => {
          const data = profile.data!.profile;
          const since = memberSince(data.createdAt);
          return (
            <>
              <View style={styles.tiles}>
                <View style={styles.tile}><LinkRow icon="chart" title="Progress" onPress={() => router.push("/progress")} /></View>
                <View style={styles.tile}><LinkRow icon="award" title="Badges" onPress={() => router.push("/badges")} /></View>
              </View>

              <Card>
                <Text style={type.section}>Personal Information</Text>
                <Field label="Full name" value={name} onChangeText={setDraft} maxLength={80} autoComplete="name" error={draft === undefined ? undefined : nameProblem(name) || undefined} />
                <View style={styles.pair}><Text style={type.helper}>Email address (read only)</Text><Text style={type.body}>{data.email}</Text></View>
                {since ? <View style={styles.pair}><Text style={type.helper}>Member since</Text><Text style={type.body}>{since}</Text></View> : null}
                {save.error ? <Notice tone="error">{save.error}</Notice> : null}
                <Button label="Save Name" busy={save.busy} disabled={Boolean(nameProblem(name)) || name.trim() === user?.name} onPress={() => void saveName()} />
              </Card>

              <View style={styles.rows}>
                <LinkRow icon="sliders" title="Settings" description="Study preferences and data" onPress={() => router.push("/settings")} />
                <LinkRow icon="lock" title="Change Password" onPress={() => setSheet("password")} />
                <LinkRow icon="user" title={data.profileImage ? "Profile Photo" : "Add Profile Photo"} description={data.profileImage ? "Change, crop or remove" : "Choose and crop a picture"} onPress={() => (data.profileImage ? setSheet("photo") : void changePhoto())} />
                <LinkRow icon="trash" title="Delete Account" description="Permanently delete your account and its data" onPress={() => setSheet("delete")} />
                <LegalLinks />
              </View>
            </>
          );
        }}
      </Loaded>

      {logout.error ? <Notice tone="error">{logout.error}</Notice> : null}
      <Button label="Log out" variant="outline" busy={logout.busy} onPress={() => void logout.run(signOut)} />

      {__DEV__ ? (
        <>
          <Text style={type.helper}>Developer tools (not shown in release builds)</Text>
          <Button label="Components" variant="ghost" onPress={() => router.push("/components")} />
          <Button label="Check connection" variant="ghost" onPress={() => router.push("/connection")} />
          <Button label="Abii animation test" variant="ghost" onPress={() => router.push("/abii")} />
        </>
      ) : null}

      {sheet === "password" ? <PasswordSheet onClose={close} /> : null}
      {sheet === "delete" ? <DeleteAccountSheet onClose={close} /> : null}
      <ListSheet visible={sheet === "photo"} title="Profile photo" onClose={close}
        options={[{ value: "change", label: "Change and crop photo", icon: "edit" }, { value: "remove", label: "Remove photo", icon: "trash" }]}
        onPick={(value) => (value === "change" ? void changePhoto() : setSheet("remove"))} />
      {sheet === "remove" ? (
        <ConfirmSheet title="Remove Profile Photo?" message="Your initials will appear in place of the photo." confirm="Remove Photo" success="Profile photo removed." onClose={close}
          onConfirm={async () => { await request("/api/account/profile-picture", { method: "DELETE" }); await profile.reload(); }} />
      ) : null}
    </TabScreen>
  );
}

const styles = StyleSheet.create({
  avatarButton: { alignSelf: "center", marginVertical: "auto" },
  busy: { position: "absolute", top: 0, bottom: 0, left: 0, right: 0, alignItems: "center", justifyContent: "center", backgroundColor: colors.scrim },
  badge: { position: "absolute", right: 0, bottom: 0, width: 32, height: 32, borderRadius: radius.pill, backgroundColor: colors.primaryActive, alignItems: "center", justifyContent: "center", borderWidth: 2, borderColor: colors.surface },
  avatar: { width: 104, height: 104, borderRadius: radius.pill, backgroundColor: colors.surface, alignItems: "center", justifyContent: "center", overflow: "hidden" },
  photo: { width: "100%", height: "100%" },
  initial: { fontFamily: fonts.bold, fontSize: 30, color: colors.onBlush },
  tiles: { flexDirection: "row", gap: spacing.md },
  tile: { flex: 1 },
  pair: { gap: 2 },
  rows: { gap: spacing.md },
});
