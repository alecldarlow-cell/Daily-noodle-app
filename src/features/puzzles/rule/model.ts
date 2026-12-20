/**
 * Rule's rules, ported line by line from dailynoodle engines/rule.js (Lab, Dec 2026): sixteen
 * tiles (shape, colour, how many) and six rules; a hidden one of them lights some tiles. Tap a
 * tile to test it (1 each), cross rules out with ✕ (free), pick one and Lock in (a wrong rule
 * costs 2). Pure TypeScript with no React or storage; the screen and the differential replay
 * (scripts/replay.js) both play it. Includes the site's fix of 20 Dec 2026 (dailynoodle#297):
 * a solved board reopened keeps its saved counts.
 */
export const SAVE_KEY = 'digi-rule-v1';
export const STREAK_KEY = 'digi-rule-streak';
export const START_MSG =
  'A hidden rule lights some tiles. Tap a tile to test it. Cross out rules with ✕ as you rule them out, then pick the one left.';
export const RESUME_MSG = 'Carrying on where you left off.';

/** The engine's colours (RC) and names. */
export const RC = ['#E4483B', '#2E5BFF', '#E0A800'];
export const SHAPES = ['circle', 'square', 'triangle'];
export const COLS = ['red', 'blue', 'yellow'];

export interface Tile {
  /** shape 0 circle, 1 square, 2 triangle */
  s: number;
  /** colour 0 red, 1 blue, 2 yellow */
  k: number;
  /** how many, 1–3 */
  n: number;
}
export type Rule =
  | ['s' | 'k' | 'n' | 'nge' | 'nle', number]
  | ['not', Rule]
  | ['and' | 'or', Rule, Rule];
export interface RuleData {
  type: 'rule';
  id: string;
  band: string;
  tiles: Tile[];
  options: Rule[];
  a: number;
  par: number;
  seed?: string;
}

export function ruleOk(r: Rule, t: Tile): boolean {
  switch (r[0]) {
    case 's':
      return t.s === r[1];
    case 'k':
      return t.k === r[1];
    case 'n':
      return t.n === r[1];
    case 'nge':
      return t.n >= r[1];
    case 'nle':
      return t.n <= r[1];
    case 'not':
      return !ruleOk(r[1], t);
    case 'and':
      return ruleOk(r[1], t) && ruleOk(r[2], t);
    case 'or':
      return ruleOk(r[1], t) || ruleOk(r[2], t);
  }
  return false;
}

/** A rule in the page's words (the engine's text): "is blue or has 2 or more". */
export function text(r: Rule): string {
  const sh = ['a circle', 'a square', 'a triangle'];
  switch (r[0]) {
    case 's':
      return `is ${sh[r[1]]}`;
    case 'k':
      return `is ${COLS[r[1]]}`;
    case 'n':
      return `has exactly ${r[1]}`;
    case 'nge':
      return `has ${r[1]} or more`;
    case 'nle':
      return `has ${r[1]} or fewer`;
    case 'not':
      return text(r[1]).replace(/^is /, 'isn’t ');
    case 'and':
      return `${text(r[1])} and ${text(r[2])}`;
    case 'or':
      return `${text(r[1])} or ${text(r[2])}`;
  }
  return '';
}

export const pattern = (p: RuleData, r: Rule) =>
  p.tiles.map((t) => (ruleOk(r, t) ? 1 : 0)).join('');

/** The fewest tests that make sure of the answer, whatever the tiles show (the engine's par). */
export function par(p: RuleData): number {
  const pats = p.options.map((o) => pattern(p, o));
  const memo = new Map<string, number>();
  const f = (set: number[]): number => {
    if (set.length <= 1) return 0;
    const k = set.join();
    if (memo.has(k)) return memo.get(k)!;
    let best = Infinity;
    for (let i = 0; i < 16; i++) {
      const a = set.filter((j) => pats[j]![i] === '1');
      const b = set.filter((j) => pats[j]![i] === '0');
      if (!a.length || !b.length) continue;
      best = Math.min(best, 1 + Math.max(f(a), f(b)));
    }
    memo.set(k, best);
    return best;
  };
  return f([0, 1, 2, 3, 4, 5]);
}

/** The page's ship gate. */
export function validate(data: unknown): { ok: boolean; checks: string[] } {
  const p = data as RuleData | null;
  if (
    !p ||
    !Array.isArray(p.tiles) ||
    p.tiles.length !== 16 ||
    !Array.isArray(p.options) ||
    p.options.length !== 6 ||
    !(p.a >= 0 && p.a < 6)
  )
    return { ok: false, checks: ['malformed board'] };
  const errs: string[] = [];
  if (new Set(p.options.map((o) => pattern(p, o))).size !== 6)
    errs.push('two rules light the same tiles');
  if (par(p) !== p.par) errs.push('par is wrong');
  return { ok: errs.length === 0, checks: errs };
}

export interface RuleState {
  p: RuleData;
  /** Which tiles the right rule lights. */
  lit: boolean[];
  /** Tiles tested, in order. */
  seen: number[];
  /** Rules crossed out, in the order the page's Set holds them. */
  crossed: number[];
  /** Wrong rules locked in, in order. */
  wrong: number[];
  /** The rule picked, or −1. */
  sel: number;
  solved: boolean;
  msg: string;
  bad: boolean;
  /** A solved board reopened: its saved counts (the site's fix). */
  done: { n: number; w: number; sc: number } | null;
}

export type Move =
  | { t: 'tile'; i: number }
  | { t: 'opt'; i: number }
  | { t: 'x'; i: number }
  | { t: 'lock' };

export function init(p: RuleData): RuleState {
  return {
    p,
    lit: [...pattern(p, p.options[p.a]!)].map((c) => c === '1'),
    seen: [],
    crossed: [],
    wrong: [],
    sel: -1,
    solved: false,
    msg: START_MSG,
    bad: false,
    done: null,
  };
}

export const score = (s: RuleState) =>
  s.done ? s.done.sc || s.done.n + 2 * s.done.w : s.seen.length + 2 * s.wrong.length;
export const tests = (n: number) => `${n} test${n === 1 ? '' : 's'}`;

/** One move. A solved board takes none, as the engine's guards. */
export function apply(s: RuleState, m: Move): RuleState {
  if (s.solved) return s;
  switch (m.t) {
    case 'tile':
      if (s.seen.includes(m.i)) return s;
      return { ...s, seen: [...s.seen, m.i], msg: s.lit[m.i] ? 'Lit.' : 'Not lit.', bad: false };
    case 'x': {
      if (s.wrong.includes(m.i)) return s; // its ✕ isn't drawn
      if (s.crossed.includes(m.i)) return { ...s, crossed: s.crossed.filter((x) => x !== m.i) };
      return { ...s, crossed: [...s.crossed, m.i], sel: s.sel === m.i ? -1 : s.sel };
    }
    case 'opt':
      if (s.wrong.includes(m.i)) return s;
      return { ...s, crossed: s.crossed.filter((x) => x !== m.i), sel: m.i };
    case 'lock':
      if (s.sel < 0) return { ...s, msg: 'Pick a rule first.', bad: true };
      if (s.sel === s.p.a) return { ...s, solved: true, sel: -1 };
      return { ...s, wrong: [...s.wrong, s.sel], sel: -1, msg: 'Not that one. +2.', bad: true };
  }
}

/** Whether the page saves the round after this move: a tile, a ✕, a pick, a wrong rule (a refused Lock in changes none of them). */
export const savesAfter = (before: RuleState, after: RuleState) =>
  after !== before &&
  !after.solved &&
  (after.seen !== before.seen ||
    after.crossed !== before.crossed ||
    after.wrong !== before.wrong ||
    after.sel !== before.sel);

/** Whether a move starts the clock on the page (a new tile, or Lock in with a rule picked). */
export const startsClock = (before: RuleState, m: Move) =>
  (m.t === 'tile' && !before.seen.includes(m.i)) || (m.t === 'lock' && before.sel >= 0);

export function timerText(secs: number): string {
  const s = Math.max(0, Math.round(secs));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

/** "Rule 12" from "DP·RULE·0012". */
export const ruleNumber = (id: string) => parseInt(String(id).split('·').pop() ?? '', 10);

export const foundMsg = (s: RuleState) => `Found in ${tests(score(s))}. Every tile is shown now.`;

/** A solved board as it reopens: every tile shown, its saved counts. */
export function restoreDone(p: RuleData, rec: Record<string, unknown>): RuleState {
  const s: RuleState = {
    ...init(p),
    solved: true,
    done: { n: Number(rec.n) || 0, w: Number(rec.w) || 0, sc: Number(rec.sc) || 0 },
  };
  return { ...s, msg: `Found in ${tests(Number(rec.sc) || 0)}.` };
}

/** What the page draws for each tile and rule. */
export function paint(s: RuleState) {
  return {
    tiles: s.p.tiles.map((_, i) =>
      s.seen.includes(i) || s.solved
        ? s.lit[i]
          ? ('lit' as const)
          : ('off' as const)
        : ('' as const),
    ),
    opts: s.p.options.map((_, i) => {
      const w = s.wrong.includes(i);
      const x = s.crossed.includes(i);
      const right = s.solved && i === s.p.a;
      return {
        cls: right
          ? ('right' as const)
          : w
            ? ('wrong' as const)
            : x
              ? ('crossed' as const)
              : s.sel === i
                ? ('sel' as const)
                : ('' as const),
        /** The ✕ is drawn (not for a wrong rule, nor once solved) and whether it's pressed. */
        xb: w || s.solved ? null : x,
      };
    }),
    tests: score(s),
    parline: `${score(s) === 1 ? 'test' : 'tests'} · par ${s.p.par}`,
  };
}
