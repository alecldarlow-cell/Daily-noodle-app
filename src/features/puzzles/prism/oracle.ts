/**
 * Deterministic move lists for a Prism board, for the differential replay (scripts/replay.js)
 * and the model's tests. The same list drives the web page's real controls and the native
 * model. `ms` is the time that passes after a move (the replay's fake clock).
 *
 * - solve: beams from a shuffled order, then each prism tapped round to its way, then Check.
 * - detour: a Check before three are placed, a prism in the wrong square, a fourth refused,
 *   a wrong Check, a long think, a Hint (and a tap on the prism it showed), the wrong prism
 *   tapped away, the rest placed, another beam, Check; starts at midnight with a live streak.
 * - resume: a part-played board kept in `rounds` (beams, a placed prism, a shown one, a wrong
 *   check, 0:42 on the clock), played on; a streak that lapsed days ago.
 * - reveal: two beams, then Reveal tapped twice.
 */
import { dayBefore, londonDay } from '@noodle/core';

import type { KV } from '@noodle/core';

import { restoreCur } from './finishing';
import { apply, done, init, ports, type Move, type PrismData, type PrismState } from './model';

export type Variant = 'solve' | 'detour' | 'resume' | 'reveal';
export const VARIANTS: readonly Variant[] = ['solve', 'detour', 'resume', 'reveal'];

export interface Step {
  move: Move;
  ms: number;
}

export interface Scenario {
  variant: Variant;
  steps: Step[];
  start: 'morning' | 'midnight';
  seed: Record<string, unknown>;
  reopen: boolean;
}

function rng(id: string, salt: string): () => number {
  let a = 0;
  for (const ch of id + salt) a = (Math.imul(a, 31) + ch.codePointAt(0)!) | 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

class Player {
  state: PrismState;
  steps: Step[] = [];
  constructor(
    data: PrismData,
    private rand: () => number,
    start?: PrismState,
  ) {
    this.state = start ?? init(data);
  }
  /** A move, then a pause (1.0–2.3 s by default). Nothing once the sheet is up. */
  do(move: Move, ms = Math.round(1000 + this.rand() * 1300)) {
    if (done(this.state)) return;
    this.state = apply(this.state, move);
    this.steps.push({ move, ms });
  }
  /** Beams not yet shone, in a shuffled order. */
  beams(k: number) {
    const left = ports(this.state.p.n).filter((p) => this.state.marks[p] === undefined);
    for (let i = left.length - 1; i > 0; i--) {
      const j = Math.floor(this.rand() * (i + 1));
      [left[i], left[j]] = [left[j]!, left[i]!];
    }
    for (const port of left.slice(0, k))
      if (this.state.marks[port] === undefined) this.do({ t: 'port', port });
  }
  /** Tap a square until its prism is the way round `o` (or until it empties, for o = -1). */
  setCell(cell: number, o: number) {
    for (let i = 0; i < 5; i++) {
      const cur = this.state.guess.get(cell);
      if (o < 0 ? cur === undefined : cur === o) return;
      this.do({ t: 'cell', cell }, Math.round(400 + this.rand() * 500));
    }
  }
  /** Every prism not yet right, placed right. */
  placeAll() {
    for (const [cell, o] of this.state.atoms)
      if (this.state.guess.get(cell) !== o && !this.state.hinted.has(cell)) this.setCell(cell, o);
  }
}

/** A square holding no prism and touching none, in order: somewhere to put a wrong one. */
function emptyCell(p: PrismData): number {
  const n = p.n;
  for (let id = 0; id < n * n; id++)
    if (
      !p.p.some(
        ([c]) =>
          Math.abs((c % n) - (id % n)) <= 1 &&
          Math.abs(Math.floor(c / n) - Math.floor(id / n)) <= 1,
      )
    )
      return id;
  return p.p.length ? (p.p[0]![0] + 2) % (n * n) : 0;
}

/** A square with nothing on it, in order. */
function freeCell(s: PrismState): number {
  for (let id = 0; id < s.p.n * s.p.n; id++) if (!s.guess.has(id) && !s.atoms.has(id)) return id;
  return 0;
}

function solve(pl: Player) {
  pl.beams(pl.state.p.bot);
  pl.placeAll();
  pl.do({ t: 'check' });
}

function detour(pl: Player) {
  const p = pl.state.p;
  const [a, b] = p.p;
  pl.beams(3);
  pl.do({ t: 'check' }); // "Place 3 prisms first."
  const w = emptyCell(p);
  pl.setCell(w, 2);
  pl.setCell(a![0], a![1]);
  pl.setCell(b![0], b![1]);
  pl.do({ t: 'cell', cell: freeCell(pl.state) }); // a fourth: refused
  pl.do({ t: 'check' }); // two right
  pl.do({ t: 'hint' }, 45_000); // a long think after it
  const shown = [...pl.state.hinted][0];
  if (shown !== undefined) pl.do({ t: 'cell', cell: shown }); // a shown prism can't be moved
  if (pl.state.guess.has(w) && !pl.state.atoms.has(w)) pl.setCell(w, -1);
  pl.placeAll();
  pl.do({ t: 'hint' }); // all right already, or the last one: refused either way
  pl.beams(1);
  pl.do({ t: 'check' });
}

function reveal(pl: Player) {
  pl.beams(2);
  pl.do({ t: 'reveal' });
  pl.do({ t: 'reveal' });
}

const PLAY: Record<Variant, (pl: Player) => void> = { solve, detour, resume: solve, reveal };

/** A part-played board, as the page keeps it: two beams, a prism placed, one shown, one wrong way round, a wrong check. */
export function kept(data: PrismData): PrismState {
  const pl = new Player(data, rng(data.id, 'kept'));
  pl.beams(2);
  const [a] = data.p;
  pl.setCell(a![0], a![1]);
  pl.do({ t: 'hint' });
  for (const [cell, o] of pl.state.atoms)
    if (!pl.state.guess.has(cell)) pl.setCell(cell, (o + 1) % 4);
  pl.do({ t: 'check' });
  return pl.state;
}

/** The round the page keeps for `kept`. */
export function keptRound(data: PrismData, at: number) {
  const k = kept(data);
  return { id: data.id, f: k.fired, g: [...k.guess], hi: [...k.hinted], w: k.wrong, s: 42, at };
}

/**
 * Nudge the pauses so the finish never lands near a half second, where the page's rounding
 * of its clock and the model's could fall either side.
 */
function settle(steps: Step[], baseMs: number, lead: number) {
  for (let i = 0; i < 20; i++) {
    const ms = baseMs + lead + steps.slice(0, -1).reduce((n, x) => n + x.ms, 0);
    const frac = (ms / 1000) % 1;
    if (frac < 0.44 || frac > 0.56) return;
    steps[0]!.ms += 150;
  }
}

/** The moves of one variant. Every list ends with the board solved or revealed. */
export function moves(data: PrismData, variant: Variant): Step[] {
  const rand = rng(data.id, variant);
  const start = variant === 'resume' ? keptState(data) : init(data);
  const pl = new Player(data, rand, start);
  PLAY[variant](pl);
  if (!done(pl.state)) throw new Error(`oracle: ${variant} did not finish ${data.id}`);
  pl.steps[pl.steps.length - 1]!.ms = 1500;
  settle(pl.steps, variant === 'resume' ? 42_000 : 0, 500);
  return pl.steps;
}

/** The kept board as the page reopens it from its round (restoreCur, as the screen does). */
function keptState(data: PrismData): PrismState {
  const doc = JSON.stringify({ v: 1, rounds: { [data.id]: keptRound(data, 0) } });
  const kv: KV = { getItem: (k) => (k === 'digi-prism-v1' ? doc : null), setItem: () => {} };
  return restoreCur(kv, data)!.state;
}

export function startAt(sc: Scenario, date: string, leadMs: number): number {
  if (sc.start === 'morning') return Date.parse(`${date}T08:15:00Z`);
  let m = Date.parse(`${date}T21:00:00Z`);
  while (londonDay(m) === date) m += 60_000;
  const playing = sc.steps.slice(0, -1).reduce((n, s) => n + s.ms, 0);
  return m - leadMs - Math.floor(playing / 2);
}

const days = (day: string, n: number) => {
  let d = day;
  for (let i = 0; i < n; i++) d = dayBefore(d);
  return d;
};
const run = (last: string, n: number) => Array.from({ length: n }, (_, i) => days(last, n - 1 - i));

/** A variant with its start time and the saves it begins from. `date` is the puzzle's day. */
export function scenario(data: PrismData, variant: Variant, date: string): Scenario {
  const steps = moves(data, variant);
  const done9 = {
    'DP·PRSM·9001': { t: '1:41', s: 101, b: 9, w: 0, h: 0, sc: 9, d: days(date, 30) },
  };
  const streak = (last: string, n: number, best: number) => ({
    last,
    streak: n,
    best,
    dates: run(last, n),
    tz: 'L',
  });
  switch (variant) {
    case 'solve':
      return { variant, steps, start: 'morning', seed: {}, reopen: true };
    case 'reveal':
      return {
        variant,
        steps,
        start: 'morning',
        seed: { 'digi-prism-streak': streak(dayBefore(date), 3, 5) },
        reopen: true,
      };
    case 'detour':
      // finishes just after midnight: the streak goes on from the puzzle's own day
      return {
        variant,
        steps,
        start: 'midnight',
        seed: {
          'digi-prism-v1': { v: 1, done: done9 },
          'digi-prism-streak': streak(date, 4, 6),
        },
        reopen: false,
      };
    case 'resume': {
      return {
        variant,
        steps,
        start: 'morning',
        seed: {
          'digi-prism-v1': {
            v: 1,
            done: done9,
            rounds: { [data.id]: keptRound(data, Date.parse(`${date}T07:00:00Z`)) },
          },
          'digi-prism-streak': streak(days(date, 5), 7, 9),
        },
        reopen: true,
      };
    }
  }
}
