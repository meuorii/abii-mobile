// What is happening on screen right now, shared by every drawing.
import { createContext } from "react";
import { createCover, createGovernor, createHold, createSlots } from "./pacing";

const still = createHold();
/** Called while a list scrolls. Drawings keep their pose until shortly after it stops. */
export const holdForScroll = () => still.hold(performance.now(), 200);
let turned = -Infinity;
/** Called when a screen comes into focus, for as long as its transition takes. */
export const holdForTransition = () => { turned = performance.now(); still.hold(turned, 350); };
/** How long until `settle` ms have passed since the last screen change. */
export const transitionLeft = (settle: number) => Math.max(0, turned + settle - performance.now());
/** A swipe between pages, until it settles. */
export const holdForSwipe = () => still.hold(performance.now(), 1500);
export const releaseHold = () => still.release();
export const isHeld = () => still.isHeld(performance.now());

export const governor = createGovernor();

export const cover = createCover();
/** How many sheets a drawing is inside. It only stops for sheets above that. */
export const CoverDepth = createContext(0);

export const MAX_MOVING_BADGES = 8;
export const badgeSlots = createSlots(MAX_MOVING_BADGES);
