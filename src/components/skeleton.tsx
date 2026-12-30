import { StyleSheet, View, type DimensionValue, type ViewStyle } from "react-native";
import Animated, { useReducedMotion } from "react-native-reanimated";
import Svg, { Defs, LinearGradient, Rect, Stop } from "react-native-svg";
import { colors, radius } from "@/theme";

/** A placeholder block with the web's light sweep. Never put the mascot in a skeleton. */
export function Skeleton({ height, width = "100%", round = radius.select, style }: { height: number; width?: DimensionValue; round?: number; style?: ViewStyle }) {
  const reduced = useReducedMotion();
  return (
    <View style={[styles.block, { height, width, borderRadius: round }, style]} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {reduced ? null : (
        <Animated.View style={[StyleSheet.absoluteFill, { animationName: { from: { transform: [{ translateX: "-100%" }] }, to: { transform: [{ translateX: "100%" }] } }, animationDuration: 2000, animationTimingFunction: "linear", animationIterationCount: "infinite" }]}>
          <Svg width="100%" height="100%">
            <Defs>
              <LinearGradient id="sweep" x1="0" y1="0" x2="1" y2="0">
                <Stop offset="0.25" stopColor="#fff" stopOpacity="0" />
                <Stop offset="0.5" stopColor="#fff" stopOpacity="0.55" />
                <Stop offset="0.75" stopColor="#fff" stopOpacity="0" />
              </LinearGradient>
            </Defs>
            <Rect width="100%" height="100%" fill="url(#sweep)" />
          </Svg>
        </Animated.View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({ block: { backgroundColor: colors.border, overflow: "hidden" } });
