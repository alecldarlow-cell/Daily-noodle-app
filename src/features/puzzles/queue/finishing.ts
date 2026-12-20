/**
 * What happens when a queue is sorted, what a reopened one shows, and the unfinished queue in
 * `digi-queue-v1.rounds[id]` (the latest also in `.cur`), exactly as engines/queue.js finish,
 * finishSheet, restoreDone, saveCur, clearCur and restoreCur do them. The screen and the replay
 * both call these.
 */
import {
  bumpPathStreak,
  dnStreak,
  forgetRound,
  holdsRound,
  keepRound,
  livePathStreak,
  londonDay,
  roundFor,
  type GridStreak,
  type KV,
  type SaveStore,
} from '@noodle/core';

import {
  init,
  queueNumber,
  RESUME_MSG,
  SAVE_KEY,
  STREAK_KEY,
  timerText,
  type QueueData,
  type QueueState,
} from './model';

const RESUMED_NOTE = ' Picked up where you left off.';

export interface FinishInfo {
  id: string;
  hero: string;
  note: string;
  share: string;
  streak: number;
  best: number;
  played: number;
  wrong: number;
}
export interface Finished extends FinishInfo {
  detail: Record<string, unknown>;
  first: boolean;
}

type Save = {
  v?: number;
  done?: unknown;
  cur?: Record<string, unknown> | null;
  rounds?: Record<string, unknown>;
};

function readJson(kv: KV, key: string): unknown {
  try {
    return JSON.parse(kv.getItem(key) || 'null') as unknown;
  } catch {
    return null;
  }
}
function readSave(kv: KV): Save {
  const s = readJson(kv, SAVE_KEY);
  return s && typeof s === 'object' ? (s as Save) : { v: 1 };
}
const doneCount = (kv: KV) => {
  const s = readSave(kv);
  return s.done && typeof s.done === 'object' ? Object.keys(s.done).length : 0;
};
function readStreak(kv: KV): GridStreak | null {
  const s = readJson(kv, STREAK_KEY);
  return s && typeof s === 'object' ? (s as GridStreak) : null;
}
export function liveStreak(kv: KV, now: number): number {
  return livePathStreak(readStreak(kv), londonDay(now));
}

/** "🚏 Queue #3 — 1:05 · 2 wrong · 🔥3" (the engine's shareText). */
export function shareQueue(id: string, time: string, wrong: number, streak: unknown): string {
  return `🚏 Queue #${queueNumber(id)} — ${time.trim()}${wrong ? ` · ${wrong} wrong` : ''}${dnStreak(String(streak))}`;
}

/** The finish's note: the wrong checks and the clues. */
export const finishNote = (wrong: number, clues: number, resumedFresh: boolean) =>
  `${wrong ? `${wrong} wrong check${wrong > 1 ? 's' : ''}, ` : 'No wrong checks, '}${clues} clues.${resumedFresh ? RESUMED_NOTE : ''}`;

/** Keep an unfinished queue beside the results (the engine's saveCur). */
export function saveCur(
  kv: KV,
  state: QueueState,
  secs: number,
  saves: SaveStore,
  now: number,
): void {
  const id = state.p.id;
  if (state.solved || saves.getDone(SAVE_KEY, id)) return;
  const s = readSave(kv);
  if (!(state.swaps || state.ticked.length || state.wrong)) return;
  keepRound(
    s,
    {
      id,
      o: state.order.slice(),
      k: state.ticked.slice(),
      m: state.wrong,
      n: state.swaps,
      s: Math.round(secs),
    },
    now,
  );
  if (!s.v) s.v = 1;
  kv.setItem(SAVE_KEY, JSON.stringify(s));
}

function clearCur(kv: KV, id: string): void {
  const s = readSave(kv);
  if (holdsRound(s, id)) {
    forgetRound(s, id);
    kv.setItem(SAVE_KEY, JSON.stringify(s));
  }
}

/** The queue kept for this puzzle, as it was left, or null (the engine's restoreCur). */
export function restoreCur(kv: KV, data: QueueData): { state: QueueState; secs: number } | null {
  const c = roundFor(readSave(kv), data.id) as Record<string, unknown> | null | undefined;
  if (!c || c.id !== data.id || !Array.isArray(c.o)) return null;
  const o = c.o as unknown[];
  if (o.slice().sort().join() !== data.start.slice().sort().join()) return null;
  const k = Array.isArray(c.k) ? (c.k as unknown[]) : [];
  const ticked: number[] = [];
  for (const i of k)
    if (
      Number.isInteger(i) &&
      (i as number) >= 0 &&
      (i as number) < data.clues.length &&
      !ticked.includes(i as number)
    )
      ticked.push(i as number);
  return {
    state: {
      ...init(data),
      order: o.slice() as number[],
      ticked,
      wrong: Number(c.m) || 0,
      swaps: Number(c.n) || 0,
      msg: RESUME_MSG,
    },
    secs: Number(c.s) || 0,
  };
}

/** Save the result and bump the streak; `now` is the instant of the Check that sorted it. */
export function commitFinish(
  state: QueueState,
  clockSecs: number,
  resumed: boolean,
  saves: SaveStore,
  kv: KV,
  now: number,
): Finished {
  const id = state.p.id;
  const first = !saves.getDone(SAVE_KEY, id);
  const secs = Math.round(clockSecs);
  const t = timerText(secs);
  const prev = readStreak(kv);
  const next = bumpPathStreak(prev, londonDay(now));
  if (next !== prev) saves.saveStreak(STREAK_KEY, next);
  saves.putDone(SAVE_KEY, id, { t, s: secs, m: state.wrong });
  clearCur(kv, id);
  const streak = next.streak || 0;
  return {
    id,
    hero: t,
    note: finishNote(state.wrong, state.p.clues.length, resumed),
    share: shareQueue(id, t, state.wrong, streak),
    streak,
    best: Math.max(next.best || 0, streak),
    played: doneCount(kv),
    wrong: state.wrong,
    detail: {
      type: 'logic-queue',
      tv: 3,
      outcome: 'solved',
      secs,
      checks: state.checks,
      reveals: 0,
      hints: 0,
    },
    first,
  };
}

export const recordTime = (rec: Record<string, unknown>) =>
  /^\d{1,4}:\d{2}$/.test(String(rec.t)) ? String(rec.t) : '0:00';

/** A finished queue reopened: its saved time and wrong checks, the live streak, no "picked up". */
export function reopenInfo(
  data: QueueData,
  rec: Record<string, unknown>,
  kv: KV,
  now: number,
): FinishInfo {
  const t = recordTime(rec);
  const wrong = Number(rec.m) || 0;
  const streak = liveStreak(kv, now);
  const st = readStreak(kv) || ({} as Partial<GridStreak>);
  return {
    id: data.id,
    hero: t,
    note: finishNote(wrong, data.clues.length, false),
    share: shareQueue(data.id, t, wrong, streak),
    streak,
    best: Math.max(st.best || 0, streak),
    played: doneCount(kv),
    wrong,
  };
}
