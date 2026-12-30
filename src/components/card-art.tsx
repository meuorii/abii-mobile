import { StyleSheet, View } from "react-native";
import Animated from "react-native-reanimated";
import { StillSvg } from "@/mascot/frame-svg";
import { colors, radius } from "@/theme";
import { BOOK, DECK } from "@/subjects/card-art";
import { holdMotion } from "./hold-card";

const hidden = { importantForAccessibility: "no-hide-descendants" as const, accessibilityElementsHidden: true };

/** A small book. Holding opens its cover on the pages. */
export function BookArt({ held }: { held: boolean }) {
  return (
    <View style={styles.book} {...hidden}>
      <StillSvg xml={BOOK.pages} width={BOOK.width} height={BOOK.height} />
      <Animated.View style={[StyleSheet.absoluteFill, holdMotion, { transformOrigin: "8% 50%", transform: [{ perspective: 400 }, { rotateY: `${held ? BOOK.open : 0}deg` }] }]}>
        <StillSvg xml={BOOK.cover} width={BOOK.width} height={BOOK.height} />
      </Animated.View>
    </View>
  );
}

/** Three cards in a fan. Holding spreads them. */
export function DeckArt({ held }: { held: boolean }) {
  const pose = held ? DECK.held : DECK.rest;
  const card = (xml: string, x: number, y: number, turn: number) => (
    <Animated.View style={[styles.mini, holdMotion, { transform: [{ translateX: x }, { translateY: y }, { rotate: `${turn}deg` }] }]}>
      <StillSvg xml={xml} width={34} height={46} />
    </Animated.View>
  );
  return (
    <View style={styles.deck} {...hidden}>
      {card(DECK.left, -pose.shift, 0, -pose.turn)}
      {card(DECK.right, pose.shift, 0, pose.turn)}
      {card(DECK.middle, 0, pose.lift, 0)}
    </View>
  );
}

/** The two layers showing under a topic card. */
export function DeckLayers({ held }: { held: boolean }) {
  const pose = held ? DECK.held : DECK.rest;
  return (
    <>
      <Animated.View style={[styles.far, holdMotion, { transform: [{ translateY: pose.far }] }]} />
      <Animated.View style={[styles.near, holdMotion, { transform: [{ translateY: pose.near }] }]} />
    </>
  );
}

const styles = StyleSheet.create({
  book: { width: BOOK.width, height: BOOK.height },
  deck: { width: 60, height: 66, borderRadius: radius.control, backgroundColor: colors.secondarySurface },
  mini: { position: "absolute", left: 13, top: 10, width: 34, height: 46, borderRadius: 8, boxShadow: "0 3px 8px rgba(48,38,43,0.14)" },
  far: { position: "absolute", left: 22, right: 22, top: 14, bottom: -9, borderRadius: 22, backgroundColor: "#FFD3E0" },
  near: { position: "absolute", left: 11, right: 11, top: 8, bottom: -4, borderRadius: 23, backgroundColor: colors.secondarySurface },
});
