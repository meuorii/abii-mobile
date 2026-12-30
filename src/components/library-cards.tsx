import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { colors, fonts, radius, shadows, sizes, spacing, type } from "@/theme";
import type { Flashcard } from "@/subjects/types";
import { FolderArt } from "./folder-art";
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
  const [pressed, setPressed] = useState(false);
  const detail = subjects ? count(subjects, "subject") : "No subjects yet";
  return (
    <View style={styles.folder}>
      <View style={styles.folderShadow} />
      <Pressable accessibilityRole="button" accessibilityLabel={`${name}, ${detail}`} onPress={onPress} onPressIn={() => setPressed(true)} onPressOut={() => setPressed(false)}>
        <FolderArt subjects={subjects} pressed={pressed} />
        <View style={styles.folderText}>
          <Text style={[type.section, styles.folderName]} numberOfLines={2}>{name}</Text>
          <Text style={styles.folderCount}>{detail}</Text>
        </View>
      </Pressable>
      <PressableScale accessibilityRole="button" accessibilityLabel={`Options for ${name}`} onPress={onMore} style={styles.folderMore}>
        <Icon name="more" size={20} />
      </PressableScale>
    </View>
  );
}

export function SubjectCard({ name, topics, cards, onPress, onMore }: { name: string; topics: number; cards: number; onPress: () => void; onMore: () => void }) {
  const detail = topics || cards ? `${count(topics, "topic")} · ${count(cards, "card")}` : "No topics yet";
  return (
    <View>
      <PressableScale accessibilityRole="button" accessibilityLabel={`${name}, ${detail}`} onPress={onPress} style={styles.subject}>
        <View style={styles.badge}><Icon name="book" size={22} color={colors.onBlush} /></View>
        <View style={styles.grow}>
          <Text style={[type.section, styles.cardTitle]} numberOfLines={2}>{name}</Text>
          <Text style={type.helper}>{detail}</Text>
        </View>
      </PressableScale>
      <View style={styles.sideMore}><More label={name} onPress={onMore} /></View>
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

type FlashcardProps = { card: Flashcard; number: number; expanded: boolean; onToggle: () => void; onMore: () => void };

export function FlashcardCard({ card, number, expanded, onToggle, onMore }: FlashcardProps) {
  const items = card.flashcardType === "items" ? card.answer.split(/[\n\r;,]+/).map((item) => item.trim()).filter(Boolean) : null;
  const shown = items && !expanded ? items.slice(0, 2) : items;
  return (
    <View>
      <Pressable accessibilityRole="button" accessibilityState={{ expanded }} accessibilityLabel={`Card ${number}. ${card.question}. Answer: ${items ? items.join(", ") : card.answer}`} onPress={onToggle} style={styles.card}>
        <View style={styles.cardTop}>
          <Text style={styles.number}>{number}</Text>
          <View style={styles.chip}><Text style={type.eyebrow}>{items ? "Enumeration" : "Standard"}</Text></View>
        </View>
        <Text style={[type.label, styles.question]} numberOfLines={expanded ? undefined : 3}>{card.question}</Text>
        <View style={styles.answer}>
          <Text style={type.helper}>Answer</Text>
          {shown ? (
            <>
              {shown.map((item, index) => <Text key={index} style={type.body} numberOfLines={expanded ? undefined : 1}>{`•  ${item}`}</Text>)}
              {items && items.length > shown.length ? <Text style={type.helper}>{`+${items.length - shown.length} more`}</Text> : null}
            </>
          ) : <Text style={type.body} numberOfLines={expanded ? undefined : 2}>{card.answer}</Text>}
        </View>
      </Pressable>
      <View style={styles.cornerMore}><More label={card.question} onPress={onMore} /></View>
    </View>
  );
}

const styles = StyleSheet.create({
  grow: { flex: 1 },
  card: { backgroundColor: colors.surface, borderRadius: radius.card, padding: 20, gap: spacing.md, ...shadows.card },
  cardTitle: { fontSize: 16, lineHeight: 21 },
  badge: { width: sizes.touch, height: sizes.touch, borderRadius: radius.control, backgroundColor: colors.secondarySurface, alignItems: "center", justifyContent: "center" },
  bottom: { flexDirection: "row", alignItems: "center", gap: spacing.md },
  go: { width: 44, height: 44, borderRadius: radius.pill, backgroundColor: colors.secondarySurface, alignItems: "center", justifyContent: "center" },
  more: { width: sizes.touch, height: sizes.touch, borderRadius: radius.pill, alignItems: "center", justifyContent: "center" },
  cornerMore: { position: "absolute", top: spacing.md, right: spacing.sm },
  subject: { flexDirection: "row", alignItems: "center", gap: spacing.md, backgroundColor: colors.surface, borderRadius: radius.card, padding: spacing.lg, paddingRight: sizes.touch + spacing.sm, minHeight: 80, ...shadows.card },
  sideMore: { position: "absolute", right: spacing.sm, top: 0, bottom: 0, justifyContent: "center" },
  cardTop: { flexDirection: "row", alignItems: "center", gap: spacing.sm, paddingRight: sizes.touch },
  number: { ...type.label, color: colors.muted, minWidth: 20 },
  question: { fontSize: 15, lineHeight: 22 },
  folder: { height: 188 },
  folderShadow: { position: "absolute", top: 24, left: 0, right: 0, bottom: 0, borderRadius: 22, ...shadows.card },
  folderText: { position: "absolute", left: 20, right: 68, bottom: 16, gap: spacing.xs },
  folderName: { fontFamily: fonts.bold, lineHeight: 22 },
  folderCount: { ...type.helper, color: "#6B2A41", fontSize: 13 },
  folderMore: { position: "absolute", right: 10, bottom: 18, width: sizes.touch, height: sizes.touch, borderRadius: radius.pill, backgroundColor: "rgba(255,255,255,0.55)", alignItems: "center", justifyContent: "center" },
  topic: { backgroundColor: colors.surface, borderRadius: radius.card, padding: spacing.md, gap: spacing.md, ...shadows.card },
  topicArt: { height: 104, borderRadius: radius.control, backgroundColor: colors.secondarySurface, alignItems: "center", justifyContent: "center" },
  mini: { position: "absolute", width: 84, height: 52, borderRadius: 8 },
  miniBack: { backgroundColor: "#F9A2BD", transform: [{ translateX: 18 }, { translateY: 6 }, { rotate: "9deg" }] },
  miniFront: { backgroundColor: colors.surface, transform: [{ rotate: "-9deg" }], padding: spacing.md, gap: 6 },
  topicText: { paddingLeft: spacing.sm },
  topicMore: { position: "absolute", top: spacing.lg, right: spacing.lg },
  line: { height: 3, borderRadius: 2, backgroundColor: colors.border },
  chip: { alignSelf: "flex-start", backgroundColor: colors.secondarySurface, borderRadius: radius.pill, paddingHorizontal: spacing.md, paddingVertical: spacing.xs },
  answer: { borderTopWidth: 1, borderTopColor: colors.border, paddingTop: spacing.md, gap: spacing.xs },
});
