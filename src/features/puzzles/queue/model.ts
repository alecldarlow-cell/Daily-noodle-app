/**
 * Queue's rules, ported line by line from dailynoodle engines/queue.js (Lab, Dec 2026): six
 * people at a bus stop and a handful of clues. Tap two people to swap them, tick clues off,
 * Check the queue. The clock is the score; wrong checks are counted. Pure TypeScript with no
 * React or storage; the screen and the differential replay (scripts/replay.js) both play it.
 */
export const SAVE_KEY = 'digi-queue-v1';
export const STREAK_KEY = 'digi-queue-streak';
/** The page's message before anything is done (its markup's #msg). */
/** The page's message before anything is done: none since 21 Dec 2026 (Alec: How to play says the rules). */
export const START_MSG = '';
export const RESUME_MSG = 'Carrying on where you left off.';
export const PICK_MSG = 'Now tap who they swap with.';
export const WRONG_MSG = 'Not quite: at least one clue isn’t met yet.';

/** The coats' colours (the engine's COAT). */
export const COAT: Record<string, string> = {
  red: '#E4483B',
  blue: '#2E5BFF',
  green: '#1F9E6B',
  yellow: '#F2C230',
  purple: '#8A4FD8',
  grey: '#8A8F9E',
};

export interface Clue {
  t:
    | 'front'
    | 'back'
    | 'pos'
    | 'behind'
    | 'ahead'
    | 'next'
    | 'notnext'
    | 'gap1'
    | 'between'
    | 'notend';
  a: number;
  b?: number;
  c?: number;
  k?: number;
  coat?: boolean;
}
export interface QueueData {
  type: 'queue';
  id: string;
  band: string;
  people: { name: string; coat: string }[];
  clues: Clue[];
  start: number[];
  seed?: string;
}

/** Whether `order` (people by index, front first) meets a clue (the engine's ok). */
export function ok(cl: Clue, order: number[]): boolean {
  const p = (x: number | undefined) => order.indexOf(x!);
  const n = order.length;
  switch (cl.t) {
    case 'front':
      return p(cl.a) === 0;
    case 'back':
      return p(cl.a) === n - 1;
    case 'pos':
      return p(cl.a) === cl.k;
    case 'behind':
      return p(cl.a) === p(cl.b) + 1;
    case 'ahead':
      return p(cl.a) < p(cl.b);
    case 'next':
      return Math.abs(p(cl.a) - p(cl.b)) === 1;
    case 'notnext':
      return Math.abs(p(cl.a) - p(cl.b)) !== 1;
    case 'gap1':
      return Math.abs(p(cl.a) - p(cl.b)) === 2;
    case 'between': {
      const a = p(cl.a);
      const b = p(cl.b);
      const c = p(cl.c);
      return (b < a && a < c) || (c < a && a < b);
    }
    case 'notend':
      return p(cl.a) !== 0 && p(cl.a) !== n - 1;
  }
  return false;
}

const ORD = ['first', 'second', 'third', 'fourth', 'fifth', 'sixth'];
/** A clue in the page's words (the engine's clueText). */
export function clueText(p: QueueData, cl: Clue): string {
  const NP = p.people.length;
  const who = (i: number, coat?: boolean) =>
    coat ? `the person in the ${p.people[i]!.coat} coat` : p.people[i]!.name;
  const A = who(cl.a, cl.coat);
  const B = cl.b != null ? who(cl.b) : '';
  const C = cl.c != null ? who(cl.c) : '';
  const s = {
    front: `${A} is at the front.`,
    back: `${A} is at the back.`,
    pos:
      A +
      (cl.k === 0
        ? ' is at the front.'
        : cl.k === NP - 1
          ? ' is at the back.'
          : ` is ${ORD[cl.k!]} in the queue.`),
    behind: `${A} is directly behind ${B}.`,
    ahead: `${A} is somewhere ahead of ${B}.`,
    next: `${A} is next to ${B}.`,
    notnext: `${A} isn’t next to ${B}.`,
    gap1: `There’s exactly one person between ${A} and ${B}.`,
    between: `${A} is somewhere between ${B} and ${C}.`,
    notend: `${A} isn’t at either end.`,
  }[cl.t];
  return s.charAt(0).toUpperCase() + s.slice(1);
}

function perms(a: number[]): number[][] {
  if (a.length < 2) return [a.slice()];
  const out: number[][] = [];
  a.forEach((x, i) => {
    for (const r of perms(a.slice(0, i).concat(a.slice(i + 1)))) out.push([x].concat(r));
  });
  return out;
}

/** The page's ship gate: exactly one order fits every clue. */
export function gate(data: unknown): { errs: string[]; answer?: number[] } {
  const p = data as QueueData | null;
  if (
    !p ||
    !Array.isArray(p.people) ||
    !Array.isArray(p.clues) ||
    !Array.isArray(p.start) ||
    p.start.length !== p.people.length
  )
    return { errs: ['malformed queue'] };
  const fit = perms(p.people.map((_, i) => i)).filter((o) => p.clues.every((cl) => ok(cl, o)));
  return fit.length === 1
    ? { errs: [], answer: fit[0] }
    : { errs: [`${fit.length} orders fit the clues`] };
}

export function validate(data: unknown): { ok: boolean; checks: string[] } {
  const g = gate(data);
  return { ok: g.errs.length === 0, checks: g.errs };
}

export interface QueueState {
  p: QueueData;
  answer: number[];
  order: number[];
  /** The place picked first, or −1. */
  sel: number;
  /** Ticked clues, in the order the page's Set holds them. */
  ticked: number[];
  wrong: number;
  swaps: number;
  solved: boolean;
  msg: string;
  bad: boolean;
  shakes: number;
  /** Check presses (dn-track.js counts each one). */
  checks: number;
}

export type Move = { t: 'slot'; i: number } | { t: 'clue'; i: number } | { t: 'check' };

export function init(p: QueueData): QueueState {
  return {
    p,
    answer: gate(p).answer ?? p.start.slice(),
    order: p.start.slice(),
    sel: -1,
    ticked: [],
    wrong: 0,
    swaps: 0,
    solved: false,
    msg: START_MSG,
    bad: false,
    shakes: 0,
    checks: 0,
  };
}

/** One move. A finished queue takes none, as the engine's guards. */
export function apply(s: QueueState, m: Move): QueueState {
  if (s.solved) return s;
  switch (m.t) {
    case 'slot': {
      const order = s.order.slice();
      let { sel, swaps } = s;
      if (sel < 0) sel = m.i;
      else {
        if (sel !== m.i) {
          [order[sel], order[m.i]] = [order[m.i]!, order[sel]!];
          swaps++;
        }
        sel = -1;
      }
      return { ...s, order, sel, swaps, msg: sel < 0 ? '' : PICK_MSG, bad: false };
    }
    case 'clue': {
      const ticked = s.ticked.includes(m.i)
        ? s.ticked.filter((x) => x !== m.i)
        : [...s.ticked, m.i];
      return { ...s, ticked };
    }
    case 'check': {
      const checks = s.checks + 1;
      if (s.order.join() === s.answer.join()) return { ...s, checks, solved: true, sel: -1 };
      return { ...s, checks, wrong: s.wrong + 1, shakes: s.shakes + 1, msg: WRONG_MSG, bad: true };
    }
  }
}

/** Whether the page saves the round after this move (every slot, clue and wrong check). */
export const savesAfter = (before: QueueState, after: QueueState) =>
  after !== before && !after.solved;

/** The engine's fmt: rounded seconds as m:ss. */
export function timerText(secs: number): string {
  const s = Math.max(0, Math.round(secs));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

/** "Queue 12" from "DP·QUEU·0012". */
export const queueNumber = (id: string) => parseInt(String(id).split('·').pop() ?? '', 10);

export const sortedMsg = (t: string) => `Sorted in ${t}.`;

/** A finished queue as it reopens: in order, its wrong checks. */
export function restoreDone(p: QueueData, rec: Record<string, unknown>, t: string): QueueState {
  const s = init(p);
  return {
    ...s,
    solved: true,
    wrong: Number(rec.m) || 0,
    order: s.answer.slice(),
    msg: sortedMsg(t),
  };
}
