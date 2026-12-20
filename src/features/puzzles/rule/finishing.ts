/**
 * What happens when a Rule board is solved, what a reopened one shows, and the unfinished board
 * in `digi-rule-v1.rounds[id]` (the latest also in `.cur`), as engines/rule.js finish,
 * finishSheet, restoreDone, saveCur, clearCur and restoreCur do them (with dailynoodle#297).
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
  RESUME_MSG,
  ruleNumber,
  SAVE_KEY,
  score,
  STREAK_KEY,
  tests,
  timerText,
  type RuleData,
  type RuleState,
} from './model';

export interface FinishInfo {
  id: string;
  hero: string;
  time: string;
  note: string;
  share: string;
  streak: number;
  best: number;
  played: number;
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

/** "💡 Rule #3 — 5 tests · par 3 · 🔥4" (the engine's shareText). */
export function shareRule(id: string, sc: number, parN: number, streak: unknown): string {
  return `💡 Rule #${ruleNumber(id)} — ${tests(sc)} · par ${parN}${dnStreak(String(streak))}`;
}

/** The finish's note (the engine's finishSheet). */
export const finishNote = (
  n: number,
  w: number,
  parN: number,
  time: string,
  resumedFresh: boolean,
) =>
  `${tests(n)}${w ? ` + 2 each for ${w} wrong rule${w > 1 ? 's' : ''}` : ''} · par ${parN} · ${time.trim()}${resumedFresh ? '. Picked up where you left off.' : ''}`;

export function saveCur(
  kv: KV,
  state: RuleState,
  secs: number,
  saves: SaveStore,
  now: number,
): void {
  const id = state.p.id;
  if (state.solved || saves.getDone(SAVE_KEY, id)) return;
  const s = readSave(kv);
  if (!(state.seen.length || state.crossed.length || state.wrong.length)) return;
  keepRound(
    s,
    {
      id,
      t: state.seen.slice(),
      x: state.crossed.slice(),
      w: state.wrong.slice(),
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

const uniq = (a: number[]) => [...new Set(a)];
const ix = (a: unknown) =>
  (Array.isArray(a) ? a : []).filter((i): i is number => Number.isInteger(i) && (i as number) >= 0);

/** The board kept for this puzzle, as it was left, or null (the engine's restoreCur). */
export function restoreCur(kv: KV, data: RuleData): { state: RuleState; secs: number } | null {
  const c = roundFor(readSave(kv), data.id) as Record<string, unknown> | null | undefined;
  if (!c || c.id !== data.id) return null;
  return {
    state: {
      ...init(data),
      seen: uniq(ix(c.t).filter((i) => i < 16)),
      crossed: uniq(ix(c.x).filter((i) => i < 6)),
      wrong: uniq(ix(c.w).filter((i) => i < 6 && i !== data.a)),
      msg: RESUME_MSG,
    },
    secs: Number(c.s) || 0,
  };
}

export function commitFinish(
  state: RuleState,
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
  const sc = score(state);
  saves.putDone(SAVE_KEY, id, { t, s: secs, n: state.seen.length, w: state.wrong.length, sc });
  clearCur(kv, id);
  const streak = next.streak || 0;
  return {
    id,
    hero: tests(sc),
    time: t,
    note: finishNote(state.seen.length, state.wrong.length, state.p.par, t, resumed),
    share: shareRule(id, sc, state.p.par, streak),
    streak,
    best: Math.max(next.best || 0, streak),
    played: doneCount(kv),
    // dn-track.js counts no Lock in (its id isn't check…), and Rule has no hint or reveal
    detail: { type: 'logic-rule', tv: 3, outcome: 'solved', secs, checks: 0, reveals: 0, hints: 0 },
    first,
  };
}

export const recordTime = (rec: Record<string, unknown>) =>
  /^\d{1,4}:\d{2}$/.test(String(rec.t)) ? String(rec.t) : '0:00';

/** A solved board reopened: its saved counts and time, the live streak, no "picked up". */
export function reopenInfo(
  data: RuleData,
  rec: Record<string, unknown>,
  kv: KV,
  now: number,
): FinishInfo {
  const t = recordTime(rec);
  const n = Number(rec.n) || 0;
  const w = Number(rec.w) || 0;
  const sc = Number(rec.sc) || n + 2 * w;
  const streak = liveStreak(kv, now);
  const st = readStreak(kv) || ({} as Partial<GridStreak>);
  return {
    id: data.id,
    hero: tests(Number(rec.sc) || 0),
    time: t,
    note: finishNote(n, w, data.par, t, false),
    share: shareRule(data.id, sc, data.par, streak),
    streak,
    best: Math.max(st.best || 0, streak),
    played: doneCount(kv),
  };
}
