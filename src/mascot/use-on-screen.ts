import { useEffect, useRef, useState, type ComponentRef } from "react";
import { useWindowDimensions, type View } from "react-native";

/** True while any part of the view is inside the window. Checked a few times a second. */
export function useOnScreen(active: boolean, initial: boolean) {
  const ref = useRef<ComponentRef<typeof View>>(null);
  const { height } = useWindowDimensions();
  const [onScreen, setOnScreen] = useState(initial);
  useEffect(() => {
    if (!active) return;
    const check = () => ref.current?.measureInWindow((_x, y, _width, size) => {
      // Not laid out yet.
      if (size) setOnScreen(y + size > 0 && y < height);
    });
    check();
    const timer = setInterval(check, 300);
    return () => clearInterval(timer);
  }, [active, height]);
  return [ref, onScreen] as const;
}
