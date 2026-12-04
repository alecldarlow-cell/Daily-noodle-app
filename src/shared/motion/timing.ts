/**
 * The app's shared motion timings (Alec's pick, 29 Nov 2026, #195): a press, an entrance
 * (a card or sheet arriving) and the finish celebration. Every animation takes its length
 * from here rather than a number of its own.
 */
export const MOTION = {
  /** A button answering a finger: the scale and shade of a press. */
  press: 150,
  /** A card or sheet arriving. */
  enter: 220,
  /** The finish sheet's celebration: each part's arrival. */
  finish: 320,
} as const;

/** The last reduced-motion answer any screen heard, for code that can't use a hook (pressable()). */
let reducedNow = false;

/** Whether motion was last asked to be reduced (false until a screen has asked). */
export function motionReduced(): boolean {
  return reducedNow;
}

/** Called by useReduceMotion whenever it has an answer. */
export function noteReduced(reduced: boolean | null): void {
  if (reduced !== null) reducedNow = reduced;
}
