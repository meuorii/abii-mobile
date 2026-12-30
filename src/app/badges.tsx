import { router } from "expo-router";
import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { BadgeArt } from "@/badges/badge-art";
import type { BadgeId, BadgeRarity } from "@/badges/types";
import { BottomSheet } from "@/components/bottom-sheet";
import { Card } from "@/components/card";
import { Rise } from "@/components/entrance";
import { AnimatedFormScreen } from "@/components/form-screen";
import { Hero } from "@/components/hero";
import { isPending, Loaded } from "@/components/loaded";
import { PageSkeleton } from "@/components/page-skeleton";
import { PressableScale } from "@/components/pressable-scale";
import { ProgressBar } from "@/components/progress-bar";
import { SegmentedTabs } from "@/components/segmented-tabs";
import { SelectField } from "@/components/sheets";
import { badgeSummary, filterBadges, memberSince, type Status } from "@/profile/logic";
import { useResource } from "@/subjects/data";
import { colors, radius, shadows, spacing, type } from "@/theme";

type Badge = { id: BadgeId; name: string; description: string; instructions: string; rarity: BadgeRarity; unlocked: boolean; unlockedAt: string | null };

const capital = (word: string) => word.charAt(0).toUpperCase() + word.slice(1);

export default function BadgesScreen() {
  const badges = useResource<{ badges: Badge[] }>("/api/badges");
  const [status, setStatus] = useState<Status>("all");
  const [rarity, setRarity] = useState("all");
  const [open, setOpen] = useState<Badge>();

  if (isPending([badges])) return <PageSkeleton variant="badges" back />;

  return (
    <AnimatedFormScreen hero={<Hero eyebrow="Your achievements" title="Every milestone matters!" description="Celebrate what you’ve earned." mood="hero-badges" back={{ label: "Profile", onPress: () => router.back() }} />}>
      <Loaded resources={[badges]} ownBlocks>
        {() => {
          const all = badges.data!.badges;
          const summary = badgeSummary(all);
          const shown = filterBadges(all, status, rarity);
          return (
            <>
              <Rise>
              <Card>
                <Text style={type.section}>Collection Progress</Text>
                <Text style={type.heading}>{`${summary.earned}/${summary.total} `}<Text style={type.muted}>badges earned</Text></Text>
                <ProgressBar value={summary.percent} label="Badges earned" />
                <View style={styles.rarities}>
                  {summary.rarities.map(([name, earned, total]) => (
                    <View key={name} style={styles.rarity}><BadgeArt id={`medal-${name as BadgeRarity}`} size={56} visible={!open} /><Text style={type.label}>{`${earned}/${total}`}</Text><Text style={type.helper}>{capital(name)}</Text></View>
                  ))}
                </View>
              </Card>
              </Rise>

              <Rise style={styles.filters}>
              <SegmentedTabs options={[{ value: "all", label: "All" }, { value: "unlocked", label: "Unlocked" }, { value: "locked", label: "Locked" }]} value={status} onChange={setStatus} />
              <SelectField label="Rarity" value={rarity} placeholder="All rarities" onChange={setRarity}
                options={[{ value: "all", label: "All rarities" }, ...summary.rarities.map(([name]) => ({ value: name, label: capital(name) }))]} />
              </Rise>

              <View style={styles.grid}>
                {shown.map((badge, index) => (
                  <Rise key={badge.id} style={styles.cell}>
                  <PressableScale style={styles.tile} onPress={() => setOpen(badge)} accessibilityRole="button" accessibilityLabel={`${badge.name}, ${badge.unlocked ? "Unlocked" : "Locked"}. View details`}>
                    <BadgeArt id={badge.id} size={96} locked={!badge.unlocked} visible={!open} delay={(index % 6) * 250} />
                    <Text style={[type.label, styles.center]}>{badge.name}</Text>
                    <Text style={[type.helper, styles.center]}>{`${capital(badge.rarity)} · ${badge.unlocked ? "Unlocked" : "Locked"}`}</Text>
                  </PressableScale>
                  </Rise>
                ))}
              </View>
              {shown.length === 0 ? <Rise><Text style={[type.muted, styles.center]}>No badges match these filters.</Text></Rise> : null}
            </>
          );
        }}
      </Loaded>

      <BottomSheet visible={Boolean(open)} title={open?.name ?? ""} onClose={() => setOpen(undefined)}>
        {open ? (
          <>
            <View style={styles.large}><BadgeArt id={open.id} size={160} locked={!open.unlocked} fps={24} label={`${open.name} badge`} /></View>
            <View style={styles.sheetRarity}>
              <BadgeArt id={`medal-${open.rarity}`} size={32} />
              <Text style={type.label}>{capital(open.rarity)}</Text>
            </View>
            <Text style={[type.body, styles.center]}>{open.description}</Text>
            <Text style={[type.muted, styles.center]}>{open.unlocked ? (open.unlockedAt ? `Earned ${memberSince(open.unlockedAt)}` : "Earned") : open.instructions}</Text>
          </>
        ) : null}
      </BottomSheet>
    </AnimatedFormScreen>
  );
}

const styles = StyleSheet.create({
  rarities: { flexDirection: "row", gap: spacing.sm },
  rarity: { flex: 1, alignItems: "center" },
  grid: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", rowGap: spacing.md },
  filters: { gap: spacing.lg },
  cell: { width: "48%" },
  tile: { flexGrow: 1, alignItems: "center", gap: spacing.xs, padding: spacing.md, borderRadius: radius.card, backgroundColor: colors.surface, ...shadows.card },
  large: { alignSelf: "center" },
  sheetRarity: { flexDirection: "row", alignSelf: "center", alignItems: "center", gap: spacing.xs },
  center: { textAlign: "center" },
});
