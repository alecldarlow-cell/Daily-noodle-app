/**
 * Prism's rules, ported line by line from dailynoodle engines/prism.js (Lab, Dec 2026): a 6×6
 * box hides right-angle prisms (three; 3 to 5 from Prism 6). The time is the score (22 Dec 2026,
 * Alec; points before that), and red rings wait for a wrong check, then hold until the next. A beam shone in from an edge comes out elsewhere (both
 * ends get the same number and colour) or straight back (R). A prism's long face turns a beam
 * 90°; a flat face sends it straight back, and a beam that turned in the square it stands in
 * turns back off that long face, retracing its path. Place prisms (tap a square: four ways
 * round, then empty), Check; a Hint shows one prism, Reveal (two taps) shows them all.
 * Pure TypeScript with no React or storage; the screen and the differential replay
 * (scripts/replay.js) both play it.
 */
export const SAVE_KEY = 'digi-prism-v1';
export const STREAK_KEY = 'digi-prism-streak';
const WORDS = [
  '',
  'One prism is',
  'Two prisms are',
  'Three prisms are',
  'Four prisms are',
  'Five prisms are',
];
/** The page's message before anything is done (its startMsg): how many prisms, and that none touch. */
export const startMsg = (k: number) =>
  `${WORDS[k] ?? `${k} prisms are`} hidden. None of them touch.`;
export const RESUME_MSG = 'Carrying on where you left off.';

/** The page's drawing unit: one square, and the ring of ports round the box. */
export const CS = 40;
/** The spectrum, in order: pair 1 red … pair 7 violet, then round again. */
export const PAIRC = ['#E53935', '#FB8C00', '#FDD835', '#43A047', '#1E88E5', '#3949AB', '#8E24AA'];
/**
 * A pair number's ink: dark on the yellow, white on the rest. The dark is the theme's `onActive`
 * (#15171C, design system 3, #332), written out because the replay runs this file in Node.
 */
export const onPair = (i: number) => (i % 7 === 2 ? '#15171C' : '#fff');
/** An R beam's colour on the page (var(--ink-soft)); the board maps it to the theme. */
export const SOFT = 'var(--ink-soft)';

export interface PrismData {
  type: 'prism';
  id: string;
  band: string;
  /** 2 from Prism 6 (23 Dec 2026): 3 to 5 prisms, the turns set by the weekday. */
  r?: number;
  n: number;
  k: number;
  /** The prisms: [cell r·n+c, orientation 0–3 (the corner holding the right angle)]. */
  p: [number, number][];
  /** Beams our solver needed. */
  bot: number;
  seed?: string;
}

/** Each orientation's two flat faces, and its long face's slope. */
export const LEGS = [
  ['L', 'B'],
  ['L', 'T'],
  ['T', 'R'],
  ['B', 'R'],
] as const;
export const HYP = ['\\', '/', '\\', '/'] as const;

/** The 24 ports: T0…T5, R0…R5, B0…B5, L0…L5 (the page's order). */
export function ports(n: number): string[] {
  const p: string[] = [];
  for (const s of 'TRBL') for (let i = 0; i < n; i++) p.push(s + i);
  return p;
}

type Cells = ReadonlyMap<number, number>;
export interface Fired {
  kind: 'X' | 'R';
  exit: string;
  path: [number, number][];
  turns: number;
}

/** The engine's fire: where a beam shone in at `port` goes. */
export function fire(P: Cells, port: string, n: number): Fired {
  const s = port[0];
  const i = +port.slice(1);
  let [r, c, dr, dc] =
    s === 'T'
      ? [-1, i, 1, 0]
      : s === 'B'
        ? [n, i, -1, 0]
        : s === 'L'
          ? [i, -1, 0, 1]
          : [i, n, 0, -1];
  const path: [number, number][] = [[r!, c!]];
  let turns = 0;
  const turn = (o: number) => {
    if (HYP[o] === '/') {
      const t = dr!;
      dr = -dc!;
      dc = -t;
    } else {
      const t = dr!;
      dr = dc!;
      dc = t;
    }
  };
  for (let k = 0; k < 4 * n * n + 8; k++) {
    const nr = r! + dr!;
    const nc = c! + dc!;
    if (k > 0 && (nr < 0 || nr >= n || nc < 0 || nc >= n)) {
      path.push([nr, nc]);
      const ex = nr < 0 ? `T${nc}` : nr >= n ? `B${nc}` : nc < 0 ? `L${nr}` : `R${nr}`;
      return { kind: ex === port ? 'R' : 'X', exit: ex, path, turns };
    }
    const o = P.get(nr * n + nc);
    if (o !== undefined) {
      const edge = dr === 1 ? 'T' : dr === -1 ? 'B' : dc === 1 ? 'L' : 'R';
      if ((LEGS[o] as readonly string[]).includes(edge)) {
        path.push([r! + dr! / 2, c! + dc! / 2]);
        dr = -dr!;
        dc = -dc!;
        const here = r! >= 0 && r! < n && c! >= 0 && c! < n ? P.get(r! * n + c!) : undefined;
        if (here !== undefined) {
          path.push([r!, c!]);
          turn(here);
        }
        continue;
      }
      r = nr;
      c = nc;
      path.push([r, c]);
      turns++;
      turn(o);
      continue;
    }
    r = nr;
    c = nc;
    path.push([r, c]);
  }
  return { kind: 'R', exit: port, path, turns };
}
const key = (f: Fired) => (f.kind === 'R' ? 'R' : f.exit);

/** The page's ship gate: a board that breaks these never renders. */
export function validate(data: unknown): { ok: boolean; checks: string[] } {
  const p = data as PrismData | null;
  if (!p || !Number.isInteger(p.n) || !Array.isArray(p.p) || p.p.length !== p.k)
    return { ok: false, checks: ['malformed board'] };
  const errs: string[] = [];
  const cells = p.p.map((x) => x[0]);
  if (
    p.p.some(
      ([cell, o]) =>
        !Number.isInteger(cell) || cell < 0 || cell >= p.n * p.n || ![0, 1, 2, 3].includes(o),
    )
  )
    errs.push('a prism is off the board');
  if (new Set(cells).size !== cells.length) errs.push('two prisms share a square');
  for (let i = 0; i < cells.length; i++)
    for (let j = i + 1; j < cells.length; j++)
      if (
        Math.abs((cells[i]! % p.n) - (cells[j]! % p.n)) <= 1 &&
        Math.abs(Math.floor(cells[i]! / p.n) - Math.floor(cells[j]! / p.n)) <= 1
      )
        errs.push('two prisms touch');
  if (!Number.isInteger(p.bot)) errs.push('no solver count');
  return { ok: errs.length === 0, checks: errs };
}

export interface PrismState {
  p: PrismData;
  atoms: Map<number, number>;
  /** port → its pair number, or "R". */
  marks: Record<string, number | 'R'>;
  fired: string[];
  pairs: number;
  beams: number;
  /** The player's prisms in the order the page's Map holds them. */
  guess: Map<number, number>;
  hinted: Set<number>;
  /** The ends of the beams that didn't fit the last wrong check: ringed until the next one. */
  rings: ReadonlySet<string>;
  /** A result from before 22 Dec 2026 keeps the points it was given (its record's sc). */
  oldPts: number | null;
  wrong: number;
  hints: number;
  solved: boolean;
  revealed: boolean;
  msg: string;
  bad: boolean;
  /** Reveal asked once: "Tap again to reveal". */
  sure: boolean;
  /** Wrong checks so far, for the box's shake. */
  shakes: number;
  /** Taps the site's tracker counts (dn-track.js): every Check, Reveal and Hint press. */
  taps: { checks: number; reveals: number; hints: number };
}

export type Move =
  | { t: 'port'; port: string }
  | { t: 'cell'; cell: number }
  | { t: 'hint' }
  | { t: 'check' }
  | { t: 'reveal' };

export function init(p: PrismData): PrismState {
  return {
    p,
    atoms: new Map(p.p.map(([c, o]) => [c, o])),
    marks: {},
    fired: [],
    pairs: 0,
    beams: 0,
    guess: new Map(),
    hinted: new Set(),
    rings: new Set(),
    oldPts: null,
    wrong: 0,
    hints: 0,
    solved: false,
    revealed: false,
    msg: startMsg(p.k),
    bad: false,
    sure: false,
    shakes: 0,
    taps: { checks: 0, reveals: 0, hints: 0 },
  };
}

export const pts = (n: number) => `${n} point${n === 1 ? '' : 's'}`;
export const done = (s: PrismState) => s.solved || s.revealed;

/** The page's shine: a beam goes in and its ends are marked. Mutates a copy's fields. */
function shine(s: PrismState, port: string): Fired {
  const f = fire(s.atoms, port, s.p.n);
  s.beams++;
  s.fired = [...s.fired, port];
  if (f.kind === 'X') {
    s.pairs++;
    s.marks = { ...s.marks, [port]: s.pairs, [f.exit]: s.pairs };
  } else s.marks = { ...s.marks, [port]: 'R' };
  return f;
}

/** Beams the placed prisms can't explain: a wrong check rings both ends of each in red. */
export function misfits(s: PrismState): Set<string> {
  const out = new Set<string>();
  if (!s.guess.size) return out;
  for (const port of s.fired) {
    const real = fire(s.atoms, port, s.p.n);
    const mine = fire(s.guess, port, s.p.n);
    if (key(real) !== key(mine)) {
      out.add(port);
      if (real.exit !== port) out.add(real.exit);
    }
  }
  return out;
}

const copy = (s: PrismState): PrismState => ({
  ...s,
  guess: new Map(s.guess),
  hinted: new Set(s.hinted),
  taps: { ...s.taps },
});

/**
 * One move. A finished board takes none, as the engine's guards. A move that changes only
 * the tap counts (a refused Hint or Check) still returns a new state.
 */
export function apply(s0: PrismState, m: Move): PrismState {
  if (done(s0)) return s0;
  const s = copy(s0);
  const K = s.p.k;
  switch (m.t) {
    case 'port': {
      if (s.marks[m.port] !== undefined || !ports(s.p.n).includes(m.port)) return s0;
      const f = shine(s, m.port);
      s.msg = f.kind === 'R' ? 'R: it came straight back.' : `It came out at the other ${s.pairs}.`;
      s.bad = false;
      return s;
    }
    case 'cell': {
      const id = m.cell;
      if (s.hinted.has(id)) return s0;
      const cur = s.guess.get(id);
      if (cur === undefined) {
        if (s.guess.size >= K) {
          s.msg = `You’ve placed ${K} already. Tap one round to empty it.`;
          s.bad = true;
          return s;
        }
        s.guess.set(id, 0);
      } else if (cur < 3) s.guess.set(id, cur + 1);
      else s.guess.delete(id);
      s.msg = s.guess.size === K ? `All ${K} placed. Check when you’re ready.` : '';
      s.bad = false;
      return s;
    }
    case 'hint': {
      s.taps.hints++;
      const unshown = [...s.atoms.keys()].filter((a) => !s.hinted.has(a));
      if (unshown.length <= 1) {
        s.msg = 'That would give the last prism away. Check instead, or reveal.';
        s.bad = true;
        return s;
      }
      const left = unshown.filter((a) => s.guess.get(a) !== s.atoms.get(a));
      if (!left.length) {
        s.msg = 'Your prisms are all right already. Check!';
        s.bad = false;
        return s;
      }
      const pick = left[0]!;
      if (!s.guess.has(pick) && s.guess.size >= K) {
        const drop = [...s.guess.keys()].find(
          (x) => !s.hinted.has(x) && s.atoms.get(x) !== s.guess.get(x),
        );
        if (drop !== undefined) s.guess.delete(drop);
      }
      s.hinted.add(pick);
      s.guess.set(pick, s.atoms.get(pick)!);
      s.hints++;
      s.msg = 'There’s a prism here, this way round. +5.';
      s.bad = false;
      return s;
    }
    case 'check': {
      s.taps.checks++;
      if (s.guess.size < K) {
        s.msg = `Place ${K} prisms first.`;
        s.bad = true;
        return s;
      }
      const right = [...s.guess].filter(([id, o]) => s.atoms.get(id) === o).length;
      if (right === K) {
        s.solved = true;
        return s;
      }
      s.wrong++;
      s.shakes++;
      s.rings = misfits(s);
      s.msg = `${right} of ${K} right. ${s.rings.size ? 'Ringed beams didn’t fit this check.' : 'Every beam so far fits, so shine more.'}`;
      s.bad = true;
      return s;
    }
    case 'reveal': {
      s.taps.reveals++;
      if (!s.sure) {
        s.sure = true;
        return s;
      }
      s.revealed = true;
      return s;
    }
  }
}

/** Whether a move is one the page saves the round after (shine, a placed or turned prism, a hint, a wrong check). */
export function savesAfter(before: PrismState, after: PrismState): boolean {
  if (after === before || done(after)) return false;
  return (
    after.beams !== before.beams ||
    after.guess.size !== before.guess.size ||
    [...after.guess].some(([k, v]) => before.guess.get(k) !== v) ||
    after.hints !== before.hints ||
    after.wrong !== before.wrong
  );
}

/** The engine's fmt: rounded seconds as m:ss. */
export function timerText(secs: number): string {
  const s = Math.max(0, Math.round(secs));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

/** "Prism 12" from "DP·PRSM·0012". */
export const prismNumber = (id: string) => parseInt(String(id).split('·').pop() ?? '', 10);

/** The message once the board is done, as the page's finish and reveal set it. */
export const solvedMsg = (t: string) =>
  `Solved in ${t}. Each beam you shone is drawn on the board.`;
export const REVEALED_MSG =
  'Green prisms you found, black ones you missed, dashed red ones were wrong.';

/** The points a result from before 22 Dec 2026 was given, or null for one scored by its time. */
export const oldPoints = (rec: Record<string, unknown>): number | null =>
  typeof rec.sc === 'number' && Number.isFinite(rec.sc) ? rec.sc : null;

/** A finished board as it reopens (the engine's restoreDone): a solved one shows its prisms found. */
export function restoreDone(p: PrismData, rec: Record<string, unknown>, t: string): PrismState {
  const s = init(p);
  if (rec.r) s.revealed = true;
  else s.solved = true;
  // the beams shone, kept with the result from 21 Dec 2026 (older results have none: the prisms alone)
  const f = Array.isArray(rec.f) ? (rec.f as unknown[]) : [];
  for (const port of f)
    if (typeof port === 'string' && ports(p.n).includes(port) && s.marks[port] === undefined)
      shine(s, port);
  s.beams = Number(rec.b) || 0;
  s.wrong = Number(rec.w) || 0;
  s.hints = Number(rec.h) || 0;
  if (!rec.r) for (const [cell, o] of s.atoms) s.guess.set(cell, o);
  if (!rec.r) s.oldPts = oldPoints(rec);
  s.msg = rec.r
    ? 'Revealed.'
    : s.oldPts === null
      ? `Solved in ${t}.`
      : `Solved: ${pts(s.oldPts)} in ${t}.`;
  s.bad = false;
  return s;
}

// ---- what the page draws, in its own units (the board and the replay both read this) ----

/** The ring of edge strips round the game's box, in drawing units (the page's PR; 21 Dec 2026, was CS). */
export const PR = 28;
/** The box's side in drawing units: n squares and the ring each side. */
export const boxUnits = (n: number, pr = PR) => n * CS + 2 * pr;
/** A beam's grid point (row or column v: -1 and n in the ring, halves on an edge) to drawing units (the page's at). */
export const at = (v: number, cs: number, n: number, pr: number) =>
  v <= -1 ? pr / 2 : v >= n ? pr + n * cs + pr / 2 : pr + (v + 0.5) * cs;

/** A port's marker centre (the page's portXY). The teaching boards keep a ring as deep as a square. */
export function portXY(port: string, cs: number, n: number, pr = cs): [number, number] {
  const s = port[0];
  const i = +port.slice(1);
  return [
    at(s === 'L' ? -1 : s === 'R' ? n : i, cs, n, pr),
    at(s === 'T' ? -1 : s === 'B' ? n : i, cs, n, pr),
  ];
}

/** A port's strip (the page's strip): as long as its square less a gap, nearly as deep as the ring. */
export function stripBox(port: string, cs: number, n: number, pr: number) {
  const [x, y] = portXY(port, cs, n, pr);
  const side = 'TB'.includes(port[0]!);
  const w = side ? cs - 6 : pr - 6;
  const h = side ? pr - 6 : cs - 6;
  return { x: x - w / 2, y: y - h / 2, width: w, height: h };
}

/** A prism's triangle in the square at (x0, y0): its right angle in corner o (the page's prismPts). */
export function prismPts(x0: number, y0: number, cs: number, o: number): [number, number][] {
  const p = cs * 0.07;
  const L = x0 + p;
  const R = x0 + cs - p;
  const T = y0 + p;
  const B = y0 + cs - p;
  return (
    [
      [
        [L, T],
        [L, B],
        [R, B],
      ],
      [
        [L, B],
        [L, T],
        [R, T],
      ],
      [
        [L, T],
        [R, T],
        [R, B],
      ],
      [
        [R, T],
        [R, B],
        [L, B],
      ],
    ] as [number, number][][]
  )[o]!;
}
export const ptsAttr = (q: [number, number][]) => q.map((x) => x.join(',')).join(' ');

export type PzClass = 'pz-mine' | 'pz-real' | 'pz-right' | 'pz-wrong';
export interface PaintPrism {
  cell: number;
  o: number;
  cls: PzClass;
}
export interface PaintBeam {
  port: string;
  colour: string;
  /** The beam's points in drawing units (the page's polyline). */
  pts: [number, number][];
}
export interface PaintPort {
  port: string;
  /** Empty for an arrow still to tap; else the pair number or R. */
  mark: '' | number | 'R';
  ring: boolean;
}
export interface Paint {
  prisms: PaintPrism[];
  beams: PaintBeam[];
  ports: PaintPort[];
  /** The counts under the box: beams used, and "2/3" placed. */
  used: number;
  placed: string;
  /** Hint and Check off, Reveal hidden: once the board is done. */
  off: boolean;
}

export function beamPts(
  P: Cells,
  port: string,
  cs: number,
  n: number,
  pr = cs,
): [number, number][] {
  return fire(P, port, n).path.map(([r, c]) => [at(c, cs, n, pr), at(r, cs, n, pr)]);
}

/** Everything the page's draw() puts on the board, in the order it draws it. */
export function paint(s: PrismState): Paint {
  const n = s.p.n;
  const fin = done(s);
  const bad: ReadonlySet<string> = fin ? new Set() : s.rings;
  const prisms: PaintPrism[] = [];
  for (let r = 0; r < n; r++)
    for (let c = 0; c < n; c++) {
      const id = r * n + c;
      const g = s.guess.get(id);
      const real = s.atoms.get(id);
      if (fin) {
        if (real !== undefined)
          prisms.push({ cell: id, o: real, cls: g === real ? 'pz-right' : 'pz-real' });
        if (g !== undefined && g !== real) prisms.push({ cell: id, o: g, cls: 'pz-wrong' });
      } else if (s.hinted.has(id)) prisms.push({ cell: id, o: real!, cls: 'pz-real' });
      else if (g !== undefined) prisms.push({ cell: id, o: g, cls: 'pz-mine' });
    }
  const beams: PaintBeam[] = fin
    ? s.fired.map((port) => {
        const m = s.marks[port];
        return {
          port,
          colour: typeof m === 'number' ? PAIRC[(m - 1) % 7]! : SOFT,
          pts: beamPts(s.atoms, port, CS, n, PR),
        };
      })
    : [];
  return {
    prisms,
    beams,
    ports: ports(n).map((port) => ({ port, mark: s.marks[port] ?? '', ring: bad.has(port) })),
    used: s.beams,
    placed: `${s.guess.size}/${s.p.k}`,
    off: fin,
  };
}

/** The recap's board (the page's recapNode): every prism, every beam shone, every marker. */
export function recapPaint(s: PrismState): Paint {
  const n = s.p.n;
  const prisms: PaintPrism[] = [...s.atoms].map(([cell, o]) => ({ cell, o, cls: 'pz-real' }));
  const beams = s.fired.map((port) => {
    const m = s.marks[port];
    return {
      port,
      colour: typeof m === 'number' ? PAIRC[(m - 1) % 7]! : SOFT,
      pts: beamPts(s.atoms, port, CS, n, PR),
    };
  });
  return {
    prisms,
    beams,
    ports: ports(n)
      .filter((port) => s.marks[port] !== undefined)
      .map((port) => ({ port, mark: s.marks[port]!, ring: false })),
    used: s.beams,
    placed: '',
    off: true,
  };
}

/** The four teaching boards under the box (the page's demos): 4×4, one beam each. */
export const DEMOS: { prisms: [number, number][]; port: string; label: string; text: string }[] = [
  {
    prisms: [],
    port: 'T1',
    label: 'Straight through.',
    text: 'Nothing in the way: it comes out opposite. Both ends get the same number and colour.',
  },
  {
    prisms: [[9, 0]],
    port: 'T1',
    label: 'Turn.',
    text: 'The long, slanted face turns a beam 90°.',
  },
  {
    prisms: [[9, 1]],
    port: 'T1',
    label: 'R · back.',
    text: 'A flat face sends the beam straight back.',
  },
  {
    prisms: [
      [9, 0],
      [11, 2],
    ],
    port: 'T1',
    label: 'Twice.',
    text: 'A beam can turn off several prisms on its way out.',
  },
];
export const DEMO_TEXT =
  'Each prism fills half its square, its right angle in one corner. Tap a square to place one and keep tapping to turn it: four ways round, then empty. Prisms never touch, not even at a corner. After a wrong check, the beams that didn’t fit are ringed in red.';
