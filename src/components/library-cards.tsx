import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import Animated from "react-native-reanimated";
import { colors, fonts, radius, shadows, sizes, spacing, type } from "@/theme";
import type { Flashcard } from "@/subjects/types";
import { sheetTilt } from "@/subjects/card-art";
import { BookArt, DeckArt, DeckLayers } from "./card-art";
import { FolderArt } from "./folder-art";
import { HoldCard, holdMotion } from "./hold-card";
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
      <HoldCard accessibilityRole="button" accessibilityLabel={`${name}, ${detail}`} onPress={onPress}>
        {({ held, tinted }) => (
          <View style={[styles.subject, tinted && styles.tinted]}>
            <BookArt held={held} />
            <View style={styles.grow}>
              <Text style={[type.section, styles.cardTitle]} numberOfLines={2}>{name}</Text>
              <Text style={styles.detail}>{detail}</Text>
            </View>
          </View>
        )}
      </HoldCard>
      <View style={styles.sideMore}><More label={name} onPress={onMore} /></View>
    </View>
  );
}

export function TopicCard({ name, cards, onPress, onMore }: { name: string; cards: number; onPress: () => void; onMore: () => void }) {
  return (
    <View style={styles.topicBox}>
      <HoldCard accessibilityRole="button" accessibilityLabel={`${name}, ${count(cards, "flashcard")}`} onPress={onPress}>
        {({ held, tinted }) => (
          <View>
            <DeckLayers held={held} />
            <View style={[styles.subject, styles.topic, tinted && styles.tinted]}>
              <DeckArt held={held} />
              <View style={styles.grow}>
                <Text style={[type.section, styles.cardTitle]} numberOfLines={2}>{name}</Text>
                <Text style={styles.detail}>{count(cards, "card")}</Text>
              </View>
            </View>
          </View>
        )}
      </HoldCard>
      <View style={styles.sideMore}><More label={name} onPress={onMore} /></View>
    </View>
  );
}

type FlashcardProps = { card: Flashcard; number: number; expanded: boolean; onToggle: () => void; onMore: () => void };

export function FlashcardCard({ card, number, expanded, onToggle, onMore }: FlashcardProps) {
  const [height, setHeight] = useState(0);
  const items = card.flashcardType === "items" ? card.answer.split(/[\n\r;,]+/).map((item) => item.trim()).filter(Boolean) : null;
  const shown = items && !expanded ? items.slice(0, 2) : items;
  return (
    <View style={styles.flashBox} onLayout={(event) => setHeight(event.nativeEvent.layout.height)}>
      <HoldCard accessibilityRole="button" accessibilityState={{ expanded }} accessibilityLabel={`Card ${number}. ${card.question}. Answer: ${items ? items.join(", ") : card.answer}`} onPress={onToggle}>
        {({ held, tinted }) => (
          <View>
            <Animated.View style={[styles.behind, holdMotion, { transform: [{ translateY: held ? 4 : 0 }, { rotate: `${held ? sheetTilt(height) : 0}deg` }] }]} />
            <Animated.View style={[styles.card, tinted && styles.tinted, holdMotion, { transform: [{ translateY: held ? -5 : 0 }, { rotate: `${held ? -sheetTilt(height) / 3 : 0}deg` }] }]}>
              <View style={styles.cardTop}>
                <View style={styles.number}><Text style={styles.numberText}>{number}</Text></View>
                <Text style={type.eyebrow}>{items ? "Enumeration" : "Standard"}</Text>
              </View>
              <Text style={[type.label, styles.question]} numberOfLines={expanded ? undefined : 3}>{card.question}</Text>
              <View style={styles.answer}>
                <Text style={styles.answerLabel}>Answer</Text>
                {shown ? (
                  <>
                    {shown.map((item, index) => <Text key={index} style={type.body} numberOfLines={expanded ? undefined : 1}>{`•  ${item}`}</Text>)}
                    {items && items.length > shown.length ? <Text style={type.helper}>{`+${items.length - shown.length} more`}</Text> : null}
                  </>
                ) : <Text style={type.body} numberOfLines={expanded ? undefined : 2}>{card.answer}</Text>}
              </View>
            </Animated.View>
          </View>
        )}
      </HoldCard>
      <View style={styles.cornerMore}><More label={card.question} onPress={onMore} /></View>
    </View>
  );
}

/** The review step of Paste & Import draws its cards the same way. */
export const flashcardStyles = () => styles;

const styles = StyleSheet.create({
  grow: { flex: 1, gap: spacing.xs },
  tinted: { backgroundColor: colors.surfaceHover },
  card: { backgroundColor: colors.surface, borderRadius: radius.card, padding: spacing.lg, gap: spacing.md, ...shadows.card },
  cardTitle: { fontFamily: fonts.bold, fontSize: 17, lineHeight: 22 },
  detail: { ...type.helper, fontSize: 13 },
  subject: { flexDirection: "row", alignItems: "center", gap: 14, backgroundColor: colors.surface, borderRadius: radius.card, paddingVertical: 14, paddingLeft: spacing.lg, paddingRight: sizes.touch + spacing.sm, minHeight: 92, ...shadows.card },
  topicBox: { marginBottom: 9 },
  topic: { paddingLeft: 14, minHeight: 94 },
  sideMore: { position: "absolute", right: spacing.sm, top: 0, bottom: 0, justifyContent: "center" },
  flashBox: { marginBottom: 6 },
  behind: { position: "absolute", top: 0, right: 0, bottom: 0, left: 0, borderRadius: radius.card, backgroundColor: "#FFC4D5" },
  cardTop: { flexDirection: "row", alignItems: "center", gap: spacing.sm, paddingRight: sizes.touch, minHeight: 28 },
  number: { minWidth: 28, height: 28, paddingHorizontal: 6, borderRadius: radius.pill, backgroundColor: colors.primary, alignItems: "center", justifyContent: "center" },
  numberText: { ...type.label, fontSize: 13, color: colors.primaryForeground },
  question: { fontSize: 15, lineHeight: 22 },
  answer: { backgroundColor: colors.surfaceHover, borderRadius: radius.control, paddingHorizontal: 14, paddingVertical: 10, gap: 2 },
  answerLabel: { ...type.eyebrow, fontSize: 11 },
  more: { width: sizes.touch, height: sizes.touch, borderRadius: radius.pill, alignItems: "center", justifyContent: "center" },
  cornerMore: { position: "absolute", top: spacing.sm, right: spacing.sm },
  folder: { height: 188 },
  folderShadow: { position: "absolute", top: 24, left: 0, right: 0, bottom: 0, borderRadius: 22, ...shadows.card },
  folderText: { position: "absolute", left: 20, right: 68, bottom: 16, gap: spacing.xs },
  folderName: { fontFamily: fonts.bold, fontSize: 18, lineHeight: 22 },
  folderCount: { ...type.helper, color: "#6B2A41", fontSize: 13 },
  folderMore: { position: "absolute", right: 10, bottom: 18, width: sizes.touch, height: sizes.touch, borderRadius: radius.pill, backgroundColor: "rgba(255,255,255,0.55)", alignItems: "center", justifyContent: "center" },
});
