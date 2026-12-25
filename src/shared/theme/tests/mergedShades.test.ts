import { puzzleTokensFor } from '../puzzle';
import { tokensFor } from '../tokens';

// Node's fs and path, typed here: the app's tsconfig has no Node types.
// eslint-disable-next-line @typescript-eslint/no-require-imports
const fs = require('fs') as {
  readFileSync(file: string, enc: 'utf8'): string;
  readdirSync(dir: string): string[];
  statSync(p: string): { isDirectory(): boolean };
};
// eslint-disable-next-line @typescript-eslint/no-require-imports
const path = require('path') as { join(...parts: string[]): string };
declare const __dirname: string;

const SRC = path.join(__dirname, '..', '..', '..');

/** Every source file under `dir`, leaving out tests (they name old values to prove them gone). */
function sourceUnder(dir: string): string[] {
  return fs.readdirSync(dir).flatMap((name) => {
    const p = path.join(dir, name);
    if (fs.statSync(p).isDirectory()) return name === 'tests' ? [] : sourceUnder(p);
    return /\.(ts|tsx)$/.test(name) && !/\.test\.tsx?$/.test(name) ? [p] : [];
  });
}

/** The near-duplicates the design system merged (dailynoodle design/README.md, design/mapping.md). */
const OLD = ['#141726', '#0F7A4E', '#157A52', '#FFEFB8', '#3B3010', '#5A5F73', '#C2362B'];

describe('GIVEN the design system’s merged shades (#332)', () => {
  describe('WHEN the house tokens are read', () => {
    it('THEN the brand green is the accent green in both schemes', () => {
      for (const scheme of ['light', 'dark']) {
        expect(tokensFor(scheme).brand).toBe('#0E7A4B');
      }
      expect(tokensFor('light').brand).toBe(tokensFor('light').accent);
    });
  });

  describe('WHEN the players’ light tokens are read', () => {
    const pt = puzzleTokensFor('light');

    it('THEN the boards’ ink, lines and blocks are the house ink', () => {
      const ink = tokensFor('light').ink;
      expect(ink).toBe('#15171C');
      expect([pt.ink, pt.line, pt.block, pt.onActive, pt.onWord]).toEqual([
        ink,
        ink,
        ink,
        ink,
        ink,
      ]);
    });

    it('THEN right answers are the accent green, the soft ink the sheet’s and the sheet’s red is `bad`', () => {
      expect(pt.good).toBe(tokensFor('light').accent);
      expect(pt.inkSoft).toBe('#545A6E');
      expect(pt.inkSoft).toBe(pt.sheetSoft);
      expect(pt.sheetBad).toBe(tokensFor('light').bad);
    });

    it('THEN the gold star’s tint is the word highlight', () => {
      expect(pt.goldTint).toBe('#FFF0B8');
      expect(pt.goldTint).toBe(pt.activeWord);
    });

    it('THEN both reds stay: the boards’ wrong-answer red is not the text red', () => {
      expect(pt.bad).toBe('#E4483B');
      expect(pt.bad).not.toBe(pt.sheetBad);
    });
  });

  describe('WHEN the players’ dark tokens are read', () => {
    const pt = puzzleTokensFor('dark');

    it('THEN ink on marigold is the house ink and the gold tint is the word highlight', () => {
      expect(pt.onActive).toBe(tokensFor('dark').onPlay);
      expect(pt.goldTint).toBe('#4A4220');
      expect(pt.goldTint).toBe(pt.activeWord);
    });
  });

  describe('WHEN the app’s source is searched for the old values', () => {
    it('THEN none is written into a component any more (only the theme’s notes name them)', () => {
      const files = sourceUnder(SRC);
      expect(files.length).toBeGreaterThan(100);
      const found = files.flatMap((f) => {
        if (/[\\/]shared[\\/]theme[\\/](puzzle|tokens)\.ts$/.test(f)) return [];
        const src = fs.readFileSync(f, 'utf8').toUpperCase();
        return OLD.filter((hex) => src.includes(hex)).map((hex) => `${f}: ${hex}`);
      });
      expect(found).toEqual([]);
    });

    it('THEN the theme files use none of them as a value', () => {
      for (const file of ['puzzle.ts', 'tokens.ts']) {
        const src = fs.readFileSync(path.join(SRC, 'shared', 'theme', file), 'utf8');
        const values = src.match(/'#[0-9A-Fa-f]{6}'/g) ?? [];
        expect(values.filter((v) => OLD.includes(v.slice(1, -1).toUpperCase()))).toEqual([]);
      }
    });
  });
});
