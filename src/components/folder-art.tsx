import { useState } from "react";
import { StyleSheet, View } from "react-native";
import Animated, { useReducedMotion } from "react-native-reanimated";
import { StillSvg } from "@/mascot/frame-svg";
import { cssEaseOut } from "@/motion";
import { FOLDER_HEIGHT, folderLayers } from "@/subjects/folder-shape";

/** The folder behind its name. Three still layers; pressing only moves them. */
export function FolderArt({ subjects, pressed }: { subjects: number; pressed: boolean }) {
  const [width, setWidth] = useState(0);
  const reduced = useReducedMotion();
  const open = pressed && !reduced;
  const layers = width ? folderLayers(width, subjects) : null;
  const moving = { transitionProperty: "transform" as const, transitionDuration: 220, transitionTimingFunction: cssEaseOut };
  const layer = (xml: string) => <StillSvg xml={xml} width={width} height={FOLDER_HEIGHT} />;
  return (
    <View style={styles.box} onLayout={(event) => setWidth(Math.round(event.nativeEvent.layout.width))} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
      {layers ? (
        <>
          {layer(layers.back)}
          {layers.sheets ? <Animated.View style={[StyleSheet.absoluteFill, moving, { transform: [{ translateY: open ? -10 : 0 }] }]}>{layer(layers.sheets)}</Animated.View> : null}
          <Animated.View style={[StyleSheet.absoluteFill, moving, { transformOrigin: "bottom", transform: [{ scaleY: open ? 0.95 : 1 }] }]}>{layer(layers.front)}</Animated.View>
        </>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({ box: { height: FOLDER_HEIGHT } });
