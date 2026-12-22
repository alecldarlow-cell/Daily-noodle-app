import { DEMOS, apply, fire, init, misfits, paint, ports, validate, type Move } from '../model';
import { prism1 } from './fixtures';

const play = (moves: Move[]) => moves.reduce(apply, init(prism1));
const place = (cell: number, o: number): Move[] =>
  Array.from({ length: o + 1 }, () => ({ t: 'cell', cell }) as Move);

describe('GIVEN the beam rules (engines/prism.js fire)', () => {
  const at = (prisms: [number, number][]) => new Map(prisms);
  it.each(DEMOS.map((d) => [d.label, d] as const))(
    'THEN the teaching board “%s” does what it says',
    (_l, d) => {
      const f = fire(at(d.prisms), d.port, 4);
      if (d.label.startsWith('R')) expect(f.kind).toBe('R');
      else expect(f.kind).toBe('X');
      if (d.label === 'Straight through.') expect(f.exit).toBe('B1');
      if (d.label === 'Turn.') expect(f.turns).toBe(1);
      if (d.label === 'Twice.') expect(f.turns).toBe(2);
    },
  );
  it('THEN every beam on a real board leaves, and the reverse beam retraces it', () => {
    const P = at(prism1.p);
    for (const port of ports(6)) {
      const f = fire(P, port, 6);
      if (f.kind === 'X') expect(fire(P, f.exit, 6).exit).toBe(port);
    }
  });
});

describe('GIVEN the ship gate', () => {
  it('THEN the real board passes and broken ones are refused', () => {
    expect(validate(prism1).ok).toBe(true);
    expect(
      validate({
        ...prism1,
        p: [
          [7, 1],
          [8, 0],
          [31, 2],
        ],
      }).checks,
    ).toContain('two prisms touch');
    expect(
      validate({
        ...prism1,
        p: [
          [7, 9],
          [19, 0],
          [31, 2],
        ],
      }).checks,
    ).toContain('a prism is off the board');
    expect(validate({ ...prism1, bot: undefined }).checks).toContain('no solver count');
    expect(validate(null).ok).toBe(false);
  });
});

describe('GIVEN a board in play', () => {
  it('WHEN a beam is shone THEN its ends are marked and the page’s words say where it went', () => {
    const s = play([{ t: 'port', port: 'T0' }]);
    expect(s.beams).toBe(1);
    expect(s.msg).toMatch(/^(R: it came straight back\.|It came out at the other 1\.)$/);
    expect(apply(s, { t: 'port', port: 'T0' })).toBe(s); // a shone port is a marker, not an arrow
  });
  it('WHEN a fourth prism is tried THEN it is refused in red, and a square cycles four ways then empties', () => {
    let s = play([...place(0, 0), ...place(2, 0), ...place(4, 0), { t: 'cell', cell: 24 }]);
    expect(s.msg).toBe('You’ve placed 3 already. Tap one round to empty it.');
    expect(s.bad).toBe(true);
    s = play(Array.from({ length: 5 }, () => ({ t: 'cell', cell: 0 }) as Move));
    expect(s.guess.has(0)).toBe(false);
  });
  it('WHEN placed prisms can’t explain a beam THEN nothing is ringed until a wrong check, and the rings hold until the next', () => {
    const ringed = (x: ReturnType<typeof play>) =>
      paint(x)
        .ports.filter((q) => q.ring)
        .map((q) => q.port);
    let s = play([
      { t: 'port', port: 'T1' },
      { t: 'port', port: 'L1' },
      ...place(0, 0),
      ...place(2, 0),
      ...place(4, 0),
    ]);
    expect(misfits(s).size).toBeGreaterThan(0);
    expect(ringed(s)).toEqual([]);
    expect(s.msg).toBe('All 3 placed. Check when you’re ready.');
    s = apply(s, { t: 'check' });
    const held = ringed(s);
    expect(held.length).toBeGreaterThan(0);
    expect(s.msg).toBe('0 of 3 right. Ringed beams didn’t fit this check.');
    for (const c of [0, 2, 4]) for (let i = 0; i < 4; i++) s = apply(s, { t: 'cell', cell: c });
    expect(misfits(s).size).toBe(0); // emptied: nothing to misfit, and still the last check's rings
    expect(ringed(s)).toEqual(held);
  });
  it('WHEN a wrong check has no beam against it THEN it says to shine more', () => {
    const s = play([...place(0, 0), ...place(2, 0), ...place(4, 0), { t: 'check' }]);
    expect(s.msg).toBe('0 of 3 right. Every beam so far fits, so shine more.');
  });
  it('GIVEN four or five prisms (Prism 6 on) THEN the count, the message and the limit follow', () => {
    const four = { ...prism1, r: 2, k: 4, p: [...prism1.p, [35, 1]] as [number, number][] };
    expect(init(four).msg).toBe('Four prisms are hidden. None of them touch.');
    expect(
      validate({
        ...four,
        p: [
          [7, 1],
          [10, 0],
          [31, 2],
          [35, 1],
        ],
      }).ok,
    ).toBe(true);
    expect(paint(init(four)).placed).toBe('0/4');
  });
  it('WHEN Check is pressed early, then wrong, THEN it says so, counts the taps, and a wrong one costs nothing', () => {
    let s = play([{ t: 'check' }]);
    expect(s.msg).toBe('Place 3 prisms first.');
    s = [...place(7, 1), ...place(19, 0), ...place(30, 0), { t: 'check' } as Move].reduce(apply, s);
    expect(s.msg).toBe('2 of 3 right. Every beam so far fits, so shine more.');
    expect(s.wrong).toBe(1);
    expect(s.taps.checks).toBe(2);
    expect(paint(s).used).toBe(0);
  });
  it('WHEN a prism is shown with three placed THEN a wrong one makes room, and the last is never given away', () => {
    let s = play([...place(7, 1), ...place(19, 0), ...place(30, 0), { t: 'hint' }]);
    expect(s.hinted.has(31)).toBe(true);
    expect(s.guess.has(30)).toBe(false);
    expect(s.msg).toBe('There’s a prism here, this way round. +5.');
    s = apply(s, { t: 'hint' });
    expect(s.msg).toBe('Your prisms are all right already. Check!');
    expect(apply(s, { t: 'cell', cell: 31 })).toBe(s); // a shown prism stays put
  });
  it('WHEN every prism is right THEN Check solves it, and nothing moves after', () => {
    const s = play([...place(7, 1), ...place(19, 0), ...place(31, 2), { t: 'check' }]);
    expect(s.solved).toBe(true);
    expect(apply(s, { t: 'port', port: 'T0' })).toBe(s);
    expect(paint(s).prisms.every((z) => z.cls === 'pz-right')).toBe(true);
  });
  it('WHEN Reveal is tapped THEN it asks once, then reveals; both taps are counted', () => {
    let s = play([{ t: 'reveal' }]);
    expect(s.sure).toBe(true);
    expect(s.revealed).toBe(false);
    s = apply(s, { t: 'reveal' });
    expect(s.revealed).toBe(true);
    expect(s.taps.reveals).toBe(2);
  });
});
