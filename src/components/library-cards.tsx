import { StyleSheet, Text, View } from "react-native";
import { colors, radius, shadows, sizes, spacing, type } from "@/theme";
import type { Flashcard } from "@/subjects/types";
import { Icon } from "./icon";
import { PressableScale } from "./pressable-scale";

const count = (value: number, word: string) => `${value} ${word}${value === 1 ? "" : "s"}`;

function More({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <PressableScale accessibilityRole="button" accessibilityLabel={`Options for ${label}`} onPress={onPress} style={styles.more} pressedStyle={{ backgroundColor: colors.secondarySurface }}>
      <Icon name="more" size={20} />
    </PressableScale>
  );
}

function Go() {
  return <View style={styles.go}><Icon name="arrow" size={18} color={colors.onBlush} /></View>;
}

/* The card opens on press; the options button is a sibling so it has its own touch area. */
export function FolderCard({ name, subjects, onPress, onMore }: { name: string; subjects: number; onPress: () => void; onMore: () => void }) {
  return (
    <View>
      <PressableScale accessibilityRole="button" accessibilityLabel={`${name}, ${count(subjects, "subject")}`} onPress={onPress} style={styles.folder}>
        <View style={styles.folderArt}>
          <View style={[styles.sheet, styles.sheetBack]} />
          <View style={[styles.sheet, styles.sheetFront]}>{[0, 1, 2, 3].map((line) => <View key={line} style={styles.line} />)}</View>
        </View>
        <View style={styles.folderTab} />
        <View style={styles.folderBody}>
          <Text style={[type.section, styles.cardTitle]} numberOfLines={1}>{name}</Text>
          <Text style={type.helper}>{count(subjects, "subject")}</Text>
        </View>
      </PressableScale>
      <View style={styles.folderMore}><More label={name} onPress={onMore} /></View>
    </View>
  );
}

export function SubjectCard({ name, folder, topics, cards, onPress, onMore }: { name: string; folder: string; topics: number; cards: number; onPress: () => void; onMore: () => void }) {
  const detail = `${count(topics, "topic")} · ${count(cards, "flashcard")}`;
  return (
    <View>
      <PressableScale accessibilityRole="button" accessibilityLabel={`${name}, ${detail}`} onPress={onPress} style={styles.card}>
        <View style={styles.top}>
          <View style={styles.badge}><Icon name="book" size={22} color={colors.onBlush} /></View>
          <View style={styles.grow}>
            <Text style={type.helper} numberOfLines={1}>{folder}</Text>
            <Text style={type.section} numberOfLines={2}>{name}</Text>
          </View>
        </View>
        <View style={styles.bottom}><Text style={[type.muted, styles.grow]}>{detail}</Text><Go /></View>
      </PressableScale>
      <View style={styles.cornerMore}><More label={name} onPress={onMore} /></View>
    </View>
  );
}

export function TopicCard({ name, cards, onPress, onMore }: { name: string; cards: number; onPress: () => void; onMore: () => void }) {
  return (
    <View>
      <PressableScale accessibilityRole="button" accessibilityLabel={`${name}, ${count(cards, "flashcard")}`} onPress={onPress} style={styles.topic}>
        <View style={styles.topicArt}>
          <View style={[styles.mini, styles.miniBack]} />
          <View style={[styles.mini, styles.miniFront]}>{[0, 1, 2].map((line) => <View key={line} style={styles.line} />)}</View>
        </View>
        <View style={styles.bottom}>
          <View style={[styles.grow, styles.topicText]}>
            <Text style={[type.section, styles.cardTitle]} numberOfLines={2}>{name}</Text>
            <Text style={type.helper}>{count(cards, "flashcard")}</Text>
          </View>
          <Go />
        </View>
      </PressableScale>
      <View style={styles.topicMore}><More label={name} onPress={onMore} /></View>
    </View>
  );
}

export function FlashcardCard({ card, onMore }: { card: Flashcard; onMore: () => void }) {
  return (
    <View style={styles.card}>
      <View style={styles.chip}><Text style={type.eyebrow}>{card.flashcardType === "items" ? "Enumeration" : "Standard"}</Text></View>
      <Text style={type.label}>{card.question}</Text>
      <View style={styles.answer}><Text style={type.muted}>{card.flashcardType === "items" ? card.answer.split(/[\n\r;,]+/).map((item) => item.trim()).filter(Boolean).join(", ") : card.answer}</Text></View>
      <View style={styles.cornerMore}><More label={card.question} onPress={onMore} /></View>
    </View>
  );
}

const styles = StyleSheet.create({
  grow: { flex: 1 },
  card: { backgroundColor: colors.surface, borderRadius: radius.card, padding: 20, gap: spacing.md, ...shadows.card },
  cardTitle: { fontSize: 16, lineHeight: 21 },
  top: { flexDirection: "row", alignItems: "center", gap: spacing.md, paddingRight: sizes.touch },
  badge: { width: sizes.touch, height: sizes.touch, borderRadius: radius.control, backgroundColor: colors.secondarySurface, alignItems: "center", justifyContent: "center" },
  bottom: { flexDirection: "row", alignItems: "center", gap: spacing.md },
  go: { width: 44, height: 44, borderRadius: radius.pill, backgroundColor: colors.secondarySurface, alignItems: "center", justifyContent: "center" },
  more: { width: sizes.touch, height: sizes.touch, borderRadius: radius.pill, alignItems: "center", justifyContent: "center" },
  cornerMore: { position: "absolute", top: spacing.md, right: spacing.sm },
  folder: { borderRadius: radius.card, overflow: "hidden", backgroundColor: colors.primary, ...shadows.card },
  folderArt: { height: 87 },
  sheet: { position: "absolute", top: 18, height: 120, borderRadius: 9 },
  sheetBack: { left: "54%", width: "34%", backgroundColor: colors.background, transform: [{ rotate: "8deg" }] },
  sheetFront: { left: "14%", width: "42%", backgroundColor: colors.surface, transform: [{ rotate: "-7deg" }], padding: spacing.lg, gap: spacing.md },
  folderTab: { width: "36%", height: 20, backgroundColor: colors.secondarySurface, borderTopRightRadius: radius.select },
  folderBody: { backgroundColor: colors.secondarySurface, paddingHorizontal: 20, paddingTop: spacing.sm, paddingBottom: spacing.lg, paddingRight: sizes.touch + spacing.lg },
  folderMore: { position: "absolute", right: spacing.sm, bottom: spacing.md },
  topic: { backgroundColor: colors.surface, borderRadius: radius.card, padding: spacing.md, gap: spacing.md, ...shadows.card },
  topicArt: { height: 104, borderRadius: radius.control, backgroundColor: colors.secondarySurface, alignItems: "center", justifyContent: "center" },
  mini: { position: "absolute", width: 84, height: 52, borderRadius: 8 },
  miniBack: { backgroundColor: "#F9A2BD", transform: [{ translateX: 18 }, { translateY: 6 }, { rotate: "9deg" }] },
  miniFront: { backgroundColor: colors.surface, transform: [{ rotate: "-9deg" }], padding: spacing.md, gap: 6 },
  topicText: { paddingLeft: spacing.sm },
  topicMore: { position: "absolute", top: spacing.lg, right: spacing.lg },
  line: { height: 3, borderRadius: 2, backgroundColor: colors.border },
  chip: { alignSelf: "flex-start", backgroundColor: colors.secondarySurface, borderRadius: radius.pill, paddingHorizontal: spacing.md, paddingVertical: spacing.xs },
  answer: { borderTopWidth: 1, borderTopColor: colors.border, paddingTop: spacing.md },
});
