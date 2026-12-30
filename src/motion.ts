// Every duration and curve in the app lives here.
import { cubicBezier, Easing, FadeIn, ReduceMotion } from "react-native-reanimated";

export const duration = { press: 120, selection: 180, quizFeedback: 240, sheet: 260, progress: 400, listFade: 200, toastIn: 200, toastOut: 150, splashIn: 400, splashOut: 420, screenIn: 420, tab: 250, entrance: 300, stagger: 50, resetAfterLeave: 500, authStagger: 60, authOut: 260 } as const;

/** How far a block rises, how many get their own step, how far inside the screen it must be, and the shift between tabs. */
export const RISE = { distance: 16, maxSteps: 4, viewMargin: 24, tabShift: 16 } as const;

/** For Reanimated CSS transitions. */
export const cssEaseOut = cubicBezier(0.23, 1, 0.32, 1);
/** For withTiming and layout animations. */
export const easeOut = Easing.bezier(0.23, 1, 0.32, 1);
export const easeSheet = Easing.bezier(0.32, 0.72, 0, 1);

/** Use on a list container on its first load only. */
export const listFadeIn = FadeIn.duration(duration.listFade).reduceMotion(ReduceMotion.System);

/** Shortest splash when there is no loop to wait for: reduced motion, or a short reload. */
export const SPLASH_MIN_MS = 1300;
