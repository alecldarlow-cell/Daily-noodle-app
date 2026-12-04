/**
 * The first-run welcome (#198; Alec, 29 Nov 2026): shown once to a new player before Today,
 * never again. "Seen" is kept under its own new key, `noodle-app-welcome`, which sync and the
 * personal link leave out (they skip `noodle-app-*`), so it stays on this phone. No existing
 * key is read differently or renamed.
 */
import type { KV } from '@noodle/core';

export const WELCOME_KEY = 'noodle-app-welcome';

/**
 * A saved result or streak of any puzzle, the Lab's included (`digi-mini-v1`,
 * `digi-doku-streak`, `digi-borderline-v1`…), or a round in progress
 * (`noodle-app-rounds-<type>`, the older `noodle-app-progress-<type>`). The website's
 * identity keys (`digi.aid`, `digi.sid`…) use a dot, so a visit alone doesn't count.
 */
const PLAYED_KEY = /^(digi-[a-z]+-(v1|streak)|noodle-app-(rounds|progress)-[a-z]+)$/;

/** The store, as far as the welcome needs it: its keys, and reads and writes. */
export type WelcomeStore = KV & { keys(): string[] };

/** Whether this phone already holds anything played: an existing player. */
export function hasPlayed(store: WelcomeStore): boolean {
  return store.keys().some((k) => PLAYED_KEY.test(k) && !!store.getItem(k));
}

/** Show the welcome: never seen on this phone, and nothing played on it. */
export function needsWelcome(store: WelcomeStore): boolean {
  return !store.getItem(WELCOME_KEY) && !hasPlayed(store);
}

/** Remember the welcome was shown, so it never shows again. */
export function markWelcomeSeen(store: WelcomeStore): void {
  if (store.getItem(WELCOME_KEY)) return;
  store.setItem(WELCOME_KEY, JSON.stringify({ v: 1, seen: true }));
}
