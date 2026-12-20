/**
 * Deterministic move lists for a Queue, for the differential replay (scripts/replay.js) and the
 * model's tests. The same list drives the web page's real controls and the native model. `ms`
 * is the time that passes after a move (the replay's fake clock).
 *
 * - solve: each clue ticked, the queue put in order a swap at a time, Check.
 * - detour: a person picked and put back, a clue ticked and unticked, a wrong Check, a long
 *   think, then sorted; starts at midnight with a live streak.
 * - resume: a part-sorted queue kept in `rounds` (swaps, a ticked clue, a wrong check, 0:42),
 *   played on; a streak that lapsed days ago.
 */
import { dayBefore, londonDay, type KV } from '@noodle/core';

import { restoreCur } from './finishing';
import { apply, init, type Move, type QueueData, type QueueState } from './model';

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

class Player {
  state: QueueState;
  steps: Step[] = [];
  constructor(
    data: QueueData,
    private rand: () => number,
    start?: QueueState,
  ) {
    this.state = start ?? init(data);
  }
  do(move: Move, ms = Math.round(800 + this.rand() * 1500)) {
    if (this.state.solved) return;
    this.state = apply(this.state, move);
    this.steps.push({ move, ms });
  }
  swap(a: number, b: number) {
    this.do({ t: 'slot', i: a }, Math.round(300 + this.rand() * 500));
    this.do({ t: 'slot', i: b });
  }
  /** One swap towards the answer, or false when it is in order. */
  step(): boolean {
    const { order, answer } = this.state;
    const i = order.findIndex((x, j) => x !== answer[j]);
    if (i < 0) return false;
    this.swap(i, order.indexOf(answer[i]!));
    return true;
  }
  sort() {
    while (this.step());
  }
  tickAll() {
    for (let i = 0; i < this.state.p.clues.length; i++)
      if (!this.state.ticked.includes(i))
        this.do({ t: 'clue', i }, Math.round(500 + this.rand() * 600));
  }
}

function solve(pl: Player) {
  pl.tickAll();
  pl.sort();
  pl.do({ t: 'check' });
}

function detour(pl: Player) {
  pl.do({ t: 'slot', i: 2 });
  pl.do({ t: 'slot', i: 2 }); // put back: no swap
  pl.do({ t: 'clue', i: 0 });
  pl.do({ t: 'clue', i: 0 }); // unticked
  pl.step();
  pl.do({ t: 'check' }, 45_000); // wrong, then a long think
  pl.do({ t: 'clue', i: 1 });
  pl.sort();
  pl.do({ t: 'check' });
}

const PLAY: Record<Variant, (pl: Player) => void> = { solve, detour, resume: solve };

/** A part-sorted queue: one swap towards the answer, a clue ticked, a wrong check. */
export function kept(data: QueueData): QueueState {
  const pl = new Player(data, rng(data.id, 'kept'));
  pl.step();
  pl.do({ t: 'clue', i: 0 });
  pl.do({ t: 'check' });
  return pl.state;
}
export function keptRound(data: QueueData, at: number) {
  const k = kept(data);
  return { id: data.id, o: k.order, k: k.ticked, m: k.wrong, n: k.swaps, s: 42, at };
}
function keptState(data: QueueData): QueueState {
  const doc = JSON.stringify({ v: 1, rounds: { [data.id]: keptRound(data, 0) } });
  const kv: KV = { getItem: (k) => (k === 'digi-queue-v1' ? doc : null), setItem: () => {} };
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

/** The moves of one variant. Every list ends with the queue sorted. */
export function moves(data: QueueData, variant: Variant): Step[] {
  const pl = new Player(
    data,
    rng(data.id, variant),
    variant === 'resume' ? keptState(data) : init(data),
  );
  PLAY[variant](pl);
  if (!pl.state.solved) throw new Error(`oracle: ${variant} did not sort ${data.id}`);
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

export function scenario(data: QueueData, variant: Variant, date: string): Scenario {
  const steps = moves(data, variant);
  const done = { 'DP·QUEU·9001': { t: '0:58', s: 58, m: 1, d: days(date, 30) } };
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
        seed: { 'digi-queue-v1': { v: 1, done }, 'digi-queue-streak': streak(date, 4, 6) },
        reopen: false,
      };
    case 'resume':
      return {
        variant,
        steps,
        start: 'morning',
        seed: {
          'digi-queue-v1': {
            v: 1,
            done,
            rounds: { [data.id]: keptRound(data, Date.parse(`${date}T07:00:00Z`)) },
          },
          'digi-queue-streak': streak(days(date, 5), 7, 9),
        },
        reopen: true,
      };
  }
}
