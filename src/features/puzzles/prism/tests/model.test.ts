import {
  DEMOS,
  apply,
  fire,
  init,
  misfits,
  paint,
  ports,
  score,
  validate,
  type Move,
} from '../model';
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
  it('WHEN placed prisms can’t explain a beam THEN both its ends are ringed', () => {
    const s = play([{ t: 'port', port: 'L1' }, ...place(0, 0)]);
    expect(misfits(s).size).toBeGreaterThan(0);
    expect(paint(s).ports.some((q) => q.ring)).toBe(true);
    expect(s.msg).toBe('Ringed beams don’t fit your prisms.');
  });
  it('WHEN Check is pressed early, then wrong, THEN it says so, counts the taps, and +5 the wrong one', () => {
    let s = play([{ t: 'check' }]);
    expect(s.msg).toBe('Place 3 prisms first.');
    s = [...place(7, 1), ...place(19, 0), ...place(30, 0), { t: 'check' } as Move].reduce(apply, s);
    expect(s.msg).toBe('2 of 3 right, in the right square and the right way round. +5.');
    expect(s.wrong).toBe(1);
    expect(s.taps.checks).toBe(2);
    expect(score(s)).toBe(5);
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
