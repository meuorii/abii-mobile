// When a block counts as seen by the person. Pure, so it can be tested.

export type View = {
  /** Height of the scrolling area, which starts at the top of the window. 0 until known. */
  height: number;
  /** Height of everything inside it. 0 until known. */
  content: number;
  offset: number;
  /** What sits over its bottom edge, such as the tab bar. */
  cover: number;
};

/** True at the end of the scroll, and when there is nothing to scroll. */
export const atEnd = ({ height, content, offset }: View) => height > 0 && content > 0 && offset >= content - height - 1;

/** `top` is the block's place in the window. Negative means it was scrolled past. */
export function isSeen(block: { top: number; height: number }, view: View, need: { share: number; most: number }) {
  if (block.height <= 0 || view.height <= 0) return false;
  if (block.top + Math.min(block.height * need.share, need.most) <= view.height - view.cover) return true;
  // Nothing more can be scrolled into place, so whatever is on screen shows.
  return atEnd(view) && block.top < view.height;
}
