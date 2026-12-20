/**
 * Deterministic move lists for a Rule board, for the differential replay (scripts/replay.js)
 * and the model's tests. `ms` is the time that passes after a move (the replay's fake clock).
 *
 * - solve: the minimax tile each time (par's own choice), every rule the tiles rule out
 *   crossed off, the one left picked and locked in.
 * - detour: Lock in with nothing picked, a wrong rule locked in, a rule crossed and brought
 *   back, a crossed rule picked (which brings it back), a tested tile tapped again, a long
 *   think, then solved; starts at midnight with a live streak.
 * - resume: a part-played board kept in `rounds` (two tiles, a crossed rule, a wrong one, 0:42).
 */
import { dayBefore, londonDay, type KV } from '@noodle/core';

import { restoreCur } from './finishing';
import { apply, init, pattern, type Move, type RuleData, type RuleState } from './model';

export type Variant = 'solve' | 'detour' | 'resume';
export const VARIANTS: readonly Variant[] = ['solve', 'detour', 'resume'];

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

/** The rules still possible after the tiles tested so far. */
function alive(s: RuleState): number[] {
  const pats = s.p.options.map((o) => pattern(s.p, o));
  return s.p.options
    .map((_, i) => i)
    .filter((i) => !s.wrong.includes(i) && s.seen.every((t) => (pats[i]![t] === '1') === s.lit[t]));
}

class Player {
  state: RuleState;
  steps: Step[] = [];
  constructor(
    data: RuleData,
    private rand: () => number,
    start?: RuleState,
  ) {
    this.state = start ?? init(data);
  }
  do(move: Move, ms = Math.round(800 + this.rand() * 1500)) {
    if (this.state.solved) return;
    this.state = apply(this.state, move);
    this.steps.push({ move, ms });
  }
  /** Cross off every rule the tiles have ruled out. */
  crossOut() {
    const live = alive(this.state);
    for (let i = 0; i < 6; i++)
      if (!live.includes(i) && !this.state.crossed.includes(i) && !this.state.wrong.includes(i))
        this.do({ t: 'x', i }, Math.round(400 + this.rand() * 500));
  }
  /** The tile that best splits the rules left (the worst case smallest). */
  bestTile(): number {
    const live = alive(this.state);
    const pats = this.state.p.options.map((o) => pattern(this.state.p, o));
    let best = -1;
    let worst = Infinity;
    for (let t = 0; t < 16; t++) {
      if (this.state.seen.includes(t)) continue;
      const on = live.filter((i) => pats[i]![t] === '1').length;
      const w = Math.max(on, live.length - on);
      if (w < worst) {
        worst = w;
        best = t;
      }
    }
    return best;
  }
  finish() {
    while (alive(this.state).length > 1) {
      this.do({ t: 'tile', i: this.bestTile() });
      this.crossOut();
    }
    this.do({ t: 'opt', i: alive(this.state)[0]! });
    this.do({ t: 'lock' });
  }
}

function solve(pl: Player) {
  pl.finish();
}

function detour(pl: Player) {
  const a = pl.state.p.a;
  const other = a === 0 ? 1 : 0;
  const third = [0, 1, 2, 3, 4, 5].find((i) => i !== a && i !== other)!;
  pl.do({ t: 'lock' }); // "Pick a rule first."
  pl.do({ t: 'tile', i: 5 });
  pl.do({ t: 'tile', i: 5 }); // already tested: nothing
  pl.do({ t: 'opt', i: other });
  pl.do({ t: 'lock' }, 45_000); // wrong, then a long think
  pl.do({ t: 'x', i: third });
  pl.do({ t: 'x', i: third }); // brought back
  pl.do({ t: 'x', i: third });
  pl.do({ t: 'opt', i: third }); // picking a crossed rule brings it back
  pl.finish();
}

const PLAY: Record<Variant, (pl: Player) => void> = { solve, detour, resume: solve };

export function kept(data: RuleData): RuleState {
  const pl = new Player(data, rng(data.id, 'kept'));
  const other = data.a === 0 ? 1 : 0;
  pl.do({ t: 'tile', i: pl.bestTile() });
  pl.do({ t: 'tile', i: pl.bestTile() });
  pl.do({ t: 'opt', i: other });
  pl.do({ t: 'lock' });
  const crossable = [0, 1, 2, 3, 4, 5].find((i) => i !== data.a && i !== other);
  pl.do({ t: 'x', i: crossable! });
  return pl.state;
}
export function keptRound(data: RuleData, at: number) {
  const k = kept(data);
  return { id: data.id, t: k.seen, x: k.crossed, w: k.wrong, s: 42, at };
}
function keptState(data: RuleData): RuleState {
  const doc = JSON.stringify({ v: 1, rounds: { [data.id]: keptRound(data, 0) } });
  const kv: KV = { getItem: (k) => (k === 'digi-rule-v1' ? doc : null), setItem: () => {} };
  return restoreCur(kv, data)!.state;
}

function settle(steps: Step[], baseMs: number, lead: number) {
  for (let i = 0; i < 20; i++) {
    const ms = baseMs + lead + steps.slice(0, -1).reduce((n, x) => n + x.ms, 0);
    const frac = (ms / 1000) % 1;
    if (frac < 0.44 || frac > 0.56) return;
    steps[0]!.ms += 150;
  }
}

export function moves(data: RuleData, variant: Variant): Step[] {
  const pl = new Player(
    data,
    rng(data.id, variant),
    variant === 'resume' ? keptState(data) : init(data),
  );
  PLAY[variant](pl);
  if (!pl.state.solved) throw new Error(`oracle: ${variant} did not solve ${data.id}`);
  pl.steps[pl.steps.length - 1]!.ms = 1500;
  settle(pl.steps, variant === 'resume' ? 42_000 : 0, 500);
  return pl.steps;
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

export function scenario(data: RuleData, variant: Variant, date: string): Scenario {
  const steps = moves(data, variant);
  const done = { 'DP·RULE·9001': { t: '0:58', s: 58, n: 3, w: 0, sc: 3, d: days(date, 30) } };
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
    case 'detour':
      return {
        variant,
        steps,
        start: 'midnight',
        seed: { 'digi-rule-v1': { v: 1, done }, 'digi-rule-streak': streak(date, 4, 6) },
        reopen: true,
      };
    case 'resume':
      return {
        variant,
        steps,
        start: 'morning',
        seed: {
          'digi-rule-v1': {
            v: 1,
            done,
            rounds: { [data.id]: keptRound(data, Date.parse(`${date}T07:00:00Z`)) },
          },
          'digi-rule-streak': streak(days(date, 5), 7, 9),
        },
        reopen: true,
      };
  }
}
