/*
 * Reckon's finish note, second sentence (Alec, 4 Dec 2026, #290), word for word as the
 * site's engines/reckon.js halfText / noteFor (dailynoodle tools/tests/unit/reckon-half.test.js):
 * "Half your guesses were within X: <band>.", from the fifth-best guess's gap.
 */
import { sheetInfo } from '../finishing';
import { halfText, init, noteFor, setRules, zone, type ReckonData } from '../model';
import { clone, reckon2 } from './fixtures';

/** Reckon 46 (4 Dec 2026, rules 2): its ten answers, from reports/2026-12-04-quiz-reckon-0046.html. */
const A46 = [1309, 70000000, 32, 1400, 13560, 7, 76, 400, 150, 4993923];
const reckon46: ReckonData = (() => {
  const P = clone(reckon2);
  P.id = 'DP·RECK·0046';
  P.date = '2026-12-04';
  P.r = 2;
  P.qs.forEach((q, i) => (q.a = A46[i]!));
  return P;
})();

/** A finished record for these guesses, zoned by the day's rules. */
const rec = (P: ReckonData, g: number[]) => {
  setRules(P);
  const z = g.map((x, i) => zone(x, P.qs[i]!.a));
  return { p: 0, b: z.filter((x) => x === 0).length, z, g, secs: 60 };
};

/** The proposal's worked examples: simulated players on Reckon 46, each guess on the real slider. */
const WORKED: [string, number[], string][] = [
  [
    '940 pts, 7 bullseyes',
    [1600, 72500000, 40, 1600, 15000, 6, 85, 460, 200, 5200000],
    'Half your guesses were within 15%: sharp reckoning.',
  ],
  [
    '880 pts, 6 bullseyes',
    [1500, 67500000, 34, 1900, 20000, 3, 85, 320, 135, 4800000],
    'Half your guesses were within 12%: sharp reckoning.',
  ],
  [
    '820 pts, 3 bullseyes',
    [1200, 110000000, 54, 1000, 10000, 6, 58, 750, 160, 3800000],
    'Half your guesses were within 32%: good reckoning.',
  ],
  [
    '580 pts, 1 bullseye',
    [775, 440000000, 180, 800, 10500, 1, 82.5, 300, 200, 3000000],
    'Half your guesses were within 67%: in the ballpark.',
  ],
  [
    '500 pts, 2 bullseyes',
    [1700, 130000000, 92.5, 540, 48000, 7, 420, 1700, 160, 700000],
    'Half your guesses were within 2.6 times either way: a tough round.',
  ],
];

afterEach(() => setRules({}));

describe('GIVEN the proposal’s worked rounds on Reckon 46', () => {
  describe.each(WORKED)('WHEN the %s round is described', (_what, g, line) => {
    it('THEN it gets its line', () => {
      expect(halfText(g, A46)).toBe(line);
    });
  });

  describe('WHEN the 820-point round finishes', () => {
    it('THEN the line follows the bullseye sentence', () => {
      expect(noteFor(reckon46, rec(reckon46, WORKED[2]![1]))).toBe(
        'Three bullseyes. Half your guesses were within 32%: good reckoning.',
      );
    });
  });
});

describe('GIVEN the fifth-best gap at a band edge', () => {
  const a = Array<number>(10).fill(1000);
  const at = (k: number) =>
    halfText(
      [1.01, 1.01, 1.01, 1.01, k, 5, 5, 5, 5, 5].map((m) => m * 1000),
      a,
    );

  describe('WHEN it is exactly on the edge', () => {
    it('THEN the edge counts as inside its band', () => {
      expect(at(1.2)).toBe('Half your guesses were within 20%: sharp reckoning.');
      expect(at(1.6)).toBe('Half your guesses were within 60%: good reckoning.');
      expect(at(2.2)).toBe('Half your guesses were within 2.2 times either way: in the ballpark.');
    });
  });

  describe('WHEN it is just past the edge', () => {
    it('THEN it rounds up and never reads as inside the edge', () => {
      expect(at(1.2001)).toBe('Half your guesses were within 21%: good reckoning.');
      expect(at(1.61)).toBe('Half your guesses were within 61%: in the ballpark.');
      expect(at(2.21)).toBe('Half your guesses were within 2.3 times either way: a tough round.');
    });
  });

  describe('WHEN it is near or at 2 times', () => {
    it('THEN under 2 times is a percentage and from 2 times a multiple', () => {
      expect(at(1.996)).toBe('Half your guesses were within 100%: in the ballpark.');
      expect(at(2)).toBe('Half your guesses were within 2 times either way: in the ballpark.');
      expect(at(1.01)).toBe('Half your guesses were within 1%: sharp reckoning.');
    });
  });
});

describe('GIVEN guesses under the answer', () => {
  describe('WHEN the round is described', () => {
    it('THEN the gap is measured from the smaller number (half is as far out as double)', () => {
      const a = Array<number>(10).fill(100);
      expect(halfText([100, 100, 100, 100, 50, 300, 300, 300, 300, 300], a)).toBe(
        'Half your guesses were within 2 times either way: in the ballpark.',
      );
      expect(halfText([100, 100, 100, 100, 80, 300, 300, 300, 300, 300], a)).toBe(
        'Half your guesses were within 25%: good reckoning.',
      );
    });
  });
});

describe('GIVEN five or more guesses spot on', () => {
  describe('WHEN the round is described', () => {
    it('THEN half were spot on; four spot on and a 1% gap is "within 1%"', () => {
      const a = Array<number>(10).fill(400);
      expect(halfText([400, 400, 400, 400, 401, 2000, 2000, 2000, 2000, 2000], a)).toBe(
        'Half your guesses were spot on: sharp reckoning.',
      );
      expect(halfText([400, 400, 400, 400, 404, 2000, 2000, 2000, 2000, 2000], a)).toBe(
        'Half your guesses were within 1%: sharp reckoning.',
      );
    });
  });
});

describe('GIVEN a finished round’s note', () => {
  describe('WHEN all ten were bullseyes', () => {
    it('THEN no line is added', () => {
      expect(noteFor(reckon46, rec(reckon46, A46.slice()))).toBe('Ten bullseyes. Perfect.');
    });
  });

  describe('WHEN there were spot-on bullseyes, or none at all', () => {
    it('THEN the line follows each kind of first sentence', () => {
      expect(
        noteFor(
          reckon46,
          rec(
            reckon46,
            A46.map((a, i) => (i < 2 ? a : a * 1.6)),
          ),
        ),
      ).toBe('Two bullseyes, all spot on. Half your guesses were within 60%: good reckoning.');
      expect(
        noteFor(
          reckon46,
          rec(
            reckon46,
            A46.map((a) => a * 1.5),
          ),
        ),
      ).toBe(
        'Ten of ten in range. Your closest was 50% out. Half your guesses were within 50%: good reckoning.',
      );
      expect(
        noteFor(
          reckon46,
          rec(
            reckon46,
            A46.map((a, i) => a * (i ? 4 : 2)),
          ),
        ),
      ).toBe(
        'Your closest was 100% out. Half your guesses were within 4 times either way: a tough round.',
      );
    });
  });

  describe('WHEN the record has fewer than five guesses (a broken save)', () => {
    it('THEN only the first sentence shows', () => {
      expect(halfText([], A46)).toBe('');
      expect(
        noteFor(reckon46, { p: 100, b: 1, z: [0, 4, 4, 4, 4, 4, 4, 4, 4, 4], g: [], secs: 9 }),
      ).toBe('One bullseye.');
    });
  });

  describe('WHEN it is a rules 1 day', () => {
    it('THEN the same edges apply: 18% out is a Close there, but still "sharp"', () => {
      const r1 = clone(reckon46);
      delete r1.r;
      const r = rec(
        r1,
        A46.map((a) => a * 1.18),
      );
      expect(r.b).toBe(0);
      expect(noteFor(r1, r)).toBe(
        'Ten of ten in range. Your closest was 18% out. Half your guesses were within 18%: sharp reckoning.',
      );
    });
  });

  describe('WHEN a finished round is reopened', () => {
    it('THEN the sheet shows the same line, worked out from the saved guesses', () => {
      const r = { ...rec(reckon46, WORKED[3]![1]), d: '2026-12-04' };
      const s = init(reckon46, { v: 1, done: { [reckon46.id]: r } }, 0);
      expect(sheetInfo(s, r, '2026-12-05').note).toBe(
        'One bullseye. Half your guesses were within 67%: in the ballpark.',
      );
    });
  });
});
