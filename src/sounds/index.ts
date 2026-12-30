import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from "expo-audio";
import * as SecureStore from "expo-secure-store";
import { useEffect, useState } from "react";

// The web app's "Classic Abii" sounds, rendered by scripts/render-sounds.mjs.
const FILES = {
  correct: require("../../assets/sounds/correct.wav") as number,
  wrong: require("../../assets/sounds/wrong.wav") as number,
  complete: require("../../assets/sounds/complete.wav") as number,
};
export type SoundName = keyof typeof FILES;

const KEY = "abii.sounds";
let enabled = true;
const listeners = new Set<(value: boolean) => void>();
const players: Partial<Record<SoundName, AudioPlayer>> = {};

const ready = SecureStore.getItemAsync(KEY)
  .then((saved) => { enabled = saved !== "off"; })
  .catch(() => undefined);
// Follow the silent switch, and never stop the learner's own music.
const mode = () => setAudioModeAsync({ playsInSilentMode: false, interruptionMode: "mixWithOthers" });
let configured: Promise<void> | undefined;

export async function playSound(name: SoundName) {
  try {
    await ready;
    if (!enabled) return;
    await (configured ??= mode());
    const player = (players[name] ??= createAudioPlayer(FILES[name]));
    await player.seekTo(0);
    player.play();
  } catch {
    // Sound is extra: a failure must never get in the way of the quiz.
  }
}

export function setSoundsEnabled(value: boolean) {
  enabled = value;
  if (!value) for (const player of Object.values(players)) player.pause();
  listeners.forEach((listener) => listener(value));
  void SecureStore.setItemAsync(KEY, value ? "on" : "off").catch(() => undefined);
}

/** The "Sound effects" choice, remembered on this phone and shared by every switch. */
export function useSoundsEnabled() {
  const [value, setValue] = useState(enabled);
  useEffect(() => {
    listeners.add(setValue);
    void ready.then(() => setValue(enabled));
    return () => { listeners.delete(setValue); };
  }, []);
  return [value, setSoundsEnabled] as const;
}
