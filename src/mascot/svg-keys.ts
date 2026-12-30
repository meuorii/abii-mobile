// react-native-svg keys drawing nodes by position and keeps an old attribute when a reused node
// no longer has it. That left the shine's rotation on an eye after the splash wink.
// So: identify a node by what it draws, and always state the two attributes that animate.

/** Written on every node outside <defs>, so a reused group can never keep an old value. */
export const ANIMATED_DEFAULTS = { transform: "translate(0 0)", opacity: 1 } as const;

/** Same tag and same drawing attributes means the same node. */
export function identify(tag: string, props: Record<string, unknown>) {
  const fixed = Object.keys(props)
    .filter((name) => name !== "children" && !(name in ANIMATED_DEFAULTS))
    .sort()
    .map((name) => `${name}=${String(props[name])}`);
  return `${tag}|${fixed.join("|")}`;
}
