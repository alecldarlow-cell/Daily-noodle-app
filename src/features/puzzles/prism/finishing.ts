/**
 * What happens when a Prism board is solved or revealed, what a reopened one shows, and the
 * unfinished board in `digi-prism-v1.rounds[id]` (the latest also in `.cur`), exactly as
 * engines/prism.js finish, reveal, finishSheet, restoreDone, saveCur, clearCur and restoreCur
 * do them. The screen and the replay both call these.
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
  fire as fireFor,
  init,
  oldPoints,
  ports,
  prismNumber,
  pts,
  RESUME_MSG,
  SAVE_KEY,
  STREAK_KEY,
  timerText,
  type PrismData,
  type PrismState,
} from './model';

const RESUMED_NOTE = ' Picked up where you left off.';

export interface FinishInfo {
  id: string;
  title: 'Solved' | 'Revealed';
  hero: string;
  /** The time, which is the hero unless the board was revealed or scored in points (the sheet keeps the page's statTime beside the score). */
  time: string;
  note: string;
  share: string;
  streak: number;
  best: number;
  played: number;
  revealed: boolean;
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

/** The engine's readSave: the document, or a fresh one. */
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

/** Whether this phone has finished any Prism (the page opens "How beams behave" when not). */
export const anyDone = (kv: KV) => doneCount(kv) > 0;

/** "🌈 Prism #3 — 1:05 · 🔥3" ("12 points · " first on an old result), or "🌈 Prism #3 — revealed" (the engine's shareText). */
export function sharePrism(
  id: string,
  revealed: boolean,
  old: number | null,
  time: string,
  streak: unknown,
): string {
  const n = prismNumber(id);
  if (revealed) return `🌈 Prism #${n} — revealed`;
  return `🌈 Prism #${n} — ${old === null ? '' : `${pts(old)} · `}${time.trim()}${dnStreak(String(streak))}`;
}

/** The finish's note (the engine's note): few beams get a word of praise, a high count is never remarked on. */
export function timeNote(
  beams: number,
  wrong: number,
  p: { k: number; bot: number },
  resumedFresh: boolean,
): string {
  const few =
    beams < p.bot
      ? ', fewer than our solver needed.'
      : beams === p.bot
        ? ', as few as our solver needed.'
        : '';
  const lead = few
    ? `Just ${beams} beam${beams === 1 ? '' : 's'}${few}`
    : `All ${p.k} prisms found${wrong ? '' : ' at the first check'}.`;
  return `${lead}${wrong ? ` ${wrong} wrong check${wrong > 1 ? 's' : ''}.` : ''}${resumedFresh ? RESUMED_NOTE : ''}`;
}
/** The note of a result scored in points, before 22 Dec 2026: the beams, what was added, the solver's count. */
export function finishNote(beams: number, wrong: number, hints: number, bot: number): string {
  const extra: string[] = [];
  if (wrong) extra.push(`${wrong} wrong check${wrong > 1 ? 's' : ''}`);
  if (hints) extra.push(`${hints} prism${hints > 1 ? 's' : ''} shown`);
  return `${beams} beam${beams === 1 ? '' : 's'}${extra.length ? ` + 5 each for ${extra.join(' and ')}` : ''}. Our solver needed ${bot}.`;
}
export const revealNote = (beams: number) =>
  `Revealed after ${beams} beam${beams === 1 ? '' : 's'}.`;

/** Keep an unfinished board beside the results (the engine's saveCur). */
export function saveCur(
  kv: KV,
  state: PrismState,
  secs: number,
  saves: SaveStore,
  now: number,
): void {
  const id = state.p.id;
  if (state.solved || state.revealed || saves.getDone(SAVE_KEY, id)) return;
  const s = readSave(kv);
  if (!(state.beams || state.guess.size)) return;
  keepRound(
    s,
    {
      id,
      f: state.fired.slice(),
      g: [...state.guess],
      hi: [...state.hinted],
      rg: [...state.rings],
      w: state.wrong,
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

/** The board kept for this puzzle, as it was left, or null (the engine's restoreCur). */
export function restoreCur(kv: KV, data: PrismData): { state: PrismState; secs: number } | null {
  const c = roundFor(readSave(kv), data.id) as Record<string, unknown> | null | undefined;
  if (!c || c.id !== data.id) return null;
  const n = data.n;
  const all = ports(n);
  const s = init(data);
  for (const port of Array.isArray(c.f) ? (c.f as unknown[]) : [])
    if (typeof port === 'string' && all.includes(port) && s.marks[port] === undefined) {
      // the engine's shine, as its restoreCur replays it
      const f = fireFor(s.atoms, port, n);
      s.beams++;
      s.fired.push(port);
      if (f.kind === 'X') {
        s.pairs++;
        s.marks[port] = s.pairs;
        s.marks[f.exit] = s.pairs;
      } else s.marks[port] = 'R';
    }
  for (const g of Array.isArray(c.g) ? (c.g as unknown[]) : []) {
    if (!Array.isArray(g)) continue;
    const [cell, o] = g as unknown[];
    if (
      Number.isInteger(cell) &&
      (cell as number) >= 0 &&
      (cell as number) < n * n &&
      [0, 1, 2, 3].includes(o as number)
    )
      s.guess.set(cell as number, o as number);
  }
  for (const cell of Array.isArray(c.hi) ? (c.hi as unknown[]) : [])
    if (s.atoms.has(cell as number)) {
      s.hinted.add(cell as number);
      s.guess.set(cell as number, s.atoms.get(cell as number)!);
    }
  s.rings = new Set(
    (Array.isArray(c.rg) ? (c.rg as unknown[]) : []).filter(
      (x): x is string => typeof x === 'string' && s.marks[x] !== undefined,
    ),
  );
  s.hints = s.hinted.size;
  s.wrong = Number(c.w) || 0;
  s.msg = RESUME_MSG;
  s.bad = false;
  return { state: s, secs: Number(c.s) || 0 };
}

/**
 * Save the result; a solve bumps the streak, a reveal doesn't (it shows the streak the page
 * opened with). `now` is the instant of the last tap.
 */
export function commitFinish(
  state: PrismState,
  clockSecs: number,
  resumed: boolean,
  openStreak: number,
  saves: SaveStore,
  kv: KV,
  now: number,
): Finished {
  const id = state.p.id;
  const first = !saves.getDone(SAVE_KEY, id);
  const secs = Math.round(clockSecs);
  const t = timerText(secs);
  let streak = openStreak;
  let best: number;
  if (state.revealed) {
    saves.putDone(SAVE_KEY, id, {
      t,
      s: secs,
      b: state.beams,
      w: state.wrong,
      h: state.hints,
      r: 1,
      f: state.fired.slice(),
    });
    best = Math.max((readStreak(kv) || ({} as Partial<GridStreak>)).best || 0, streak);
  } else {
    const prev = readStreak(kv);
    const next = bumpPathStreak(prev, londonDay(now));
    if (next !== prev) saves.saveStreak(STREAK_KEY, next);
    streak = next.streak || 0;
    saves.putDone(SAVE_KEY, id, {
      t,
      s: secs,
      b: state.beams,
      w: state.wrong,
      h: state.hints,
      f: state.fired.slice(),
    });
    best = Math.max(next.best || 0, streak);
  }
  clearCur(kv, id);
  return {
    id,
    title: state.revealed ? 'Revealed' : 'Solved',
    hero: state.revealed ? 'Revealed' : t,
    time: t,
    note: state.revealed
      ? revealNote(state.beams)
      : timeNote(state.beams, state.wrong, state.p, resumed),
    share: sharePrism(id, state.revealed, null, t, streak),
    streak,
    best,
    played: doneCount(kv),
    revealed: state.revealed,
    detail: {
      type: 'logic-prism',
      tv: 3,
      // dn-track.js: only a button with id revealAll makes a finish "revealed"
      outcome: 'solved',
      secs,
      checks: state.taps.checks,
      reveals: state.taps.reveals,
      hints: state.taps.hints,
    },
    first,
  };
}

/** The saved time as the engine reads it back: "0:00" for anything that isn't a clock. */
export const recordTime = (rec: Record<string, unknown>) =>
  /^\d{1,4}:\d{2}$/.test(String(rec.t)) ? String(rec.t) : '0:00';

/** A finished board reopened: its saved result, the live streak, no "picked up". */
export function reopenInfo(
  data: PrismData,
  rec: Record<string, unknown>,
  kv: KV,
  now: number,
): FinishInfo {
  const t = recordTime(rec);
  const revealed = !!rec.r;
  const beams = Number(rec.b) || 0;
  const wrong = Number(rec.w) || 0;
  const hints = Number(rec.h) || 0;
  const old = revealed ? null : oldPoints(rec);
  const streak = liveStreak(kv, now);
  const st = readStreak(kv) || ({} as Partial<GridStreak>);
  return {
    id: data.id,
    title: revealed ? 'Revealed' : 'Solved',
    hero: revealed ? 'Revealed' : old === null ? t : pts(old),
    time: t,
    note: revealed
      ? revealNote(beams)
      : old === null
        ? timeNote(beams, wrong, data, false)
        : finishNote(beams, wrong, hints, data.bot),
    share: sharePrism(data.id, revealed, old, t, streak),
    streak,
    best: Math.max(st.best || 0, streak),
    played: doneCount(kv),
    revealed,
  };
}
